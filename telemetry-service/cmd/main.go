package main

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/PUSHAPKA/telemetry-service/internal/handlers"
	"github.com/PUSHAPKA/telemetry-service/internal/kafka"
	"github.com/PUSHAPKA/telemetry-service/internal/services"

	"github.com/gorilla/mux"
	"github.com/gorilla/websocket"
	"github.com/redis/go-redis/v9"
	"github.com/jackc/pgx/v5/pgxpool"
)

func main() {
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()

	// Database
	dbPool, err := pgxpool.New(ctx, getEnv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/PUSHAPKA"))
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer dbPool.Close()

	// Redis
	rdb := redis.NewClient(&redis.Options{
		Addr:     getEnv("REDIS_URL", "localhost:6379"),
		Password: getEnv("REDIS_PASSWORD", ""),
		DB:       0,
	})
	defer rdb.Close()

	// Kafka Producer
	kafkaProducer, err := kafka.NewProducer(getEnv("KAFKA_BROKERS", "localhost:9092"))
	if err != nil {
		log.Fatalf("Failed to create Kafka producer: %v", err)
	}
	defer kafkaProducer.Close()

	// Services
	telemetrySvc := services.NewTelemetryService(dbPool, rdb, kafkaProducer)
	geofenceSvc := services.NewGeofenceService(dbPool, rdb, kafkaProducer)
	vehicleHealthSvc := services.NewVehicleHealthService(dbPool, rdb, kafkaProducer)

	// WebSocket upgrader
	upgrader := websocket.Upgrader{
		CheckOrigin: func(r *http.Request) bool {
			return true
		},
		ReadBufferSize:  1024,
		WriteBufferSize: 1024,
	}

	// Handlers
	telemetryHandler := handlers.NewTelemetryHandler(telemetrySvc, geofenceSvc, vehicleHealthSvc, upgrader, rdb)

	// Router
	router := mux.NewRouter()
	v1 := router.PathPrefix("/api/v1").Subrouter()

	v1.HandleFunc("/telemetry/ingest", telemetryHandler.IngestTelemetry).Methods("POST")
	v1.HandleFunc("/telemetry/vehicle/{vehicleId}/latest", telemetryHandler.GetLatestTelemetry).Methods("GET")
	v1.HandleFunc("/telemetry/vehicle/{vehicleId}/history", telemetryHandler.GetTelemetryHistory).Methods("GET")
	v1.HandleFunc("/telemetry/ride/{rideId}/path", telemetryHandler.GetRidePath).Methods("GET")
	v1.HandleFunc("/vehicles/nearby", telemetryHandler.GetNearbyVehicles).Methods("GET")
	v1.HandleFunc("/ws/vehicle/{vehicleId}", telemetryHandler.VehicleWebSocket)
	v1.HandleFunc("/ws/ride/{rideId}/track", telemetryHandler.RideTrackingWebSocket)
	v1.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		fmt.Fprintln(w, `{"status":"healthy","service":"PUSHAPKA-telemetry"}`)
	}).Methods("GET")

	// Kafka consumers
	go kafka.StartConsumer(ctx, getEnv("KAFKA_BROKERS", "localhost:9092"), "telemetry-service", []string{
		"iot.vehicle_telemetry",
		"iot.vehicle_command_response",
	}, telemetryHandler.HandleKafkaMessage)

	// HTTP server
	srv := &http.Server{
		Addr:         fmt.Sprintf(":%s", getEnv("PORT", "3010")),
		Handler:      router,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	go func() {
		log.Printf("PUSHAPKA Telemetry Service listening on %s", srv.Addr)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("Server error: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Println("Shutting down telemetry service...")
	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer shutdownCancel()

	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Printf("Server forced to shutdown: %v", err)
	}

	log.Println("Telemetry service stopped")
}

func getEnv(key, defaultVal string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return defaultVal
}

