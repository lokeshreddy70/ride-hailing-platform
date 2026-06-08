package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"sync"
	"time"

	"github.com/gorilla/mux"
	"github.com/gorilla/websocket"
	"github.com/PUSHAPKA/telemetry-service/internal/models"
	"github.com/PUSHAPKA/telemetry-service/internal/services"
	"github.com/redis/go-redis/v9"
)

type TelemetryHandler struct {
	telemetrySvc    *services.TelemetryService
	geofenceSvc     *services.GeofenceService
	vehicleHealthSvc *services.VehicleHealthService
	upgrader        websocket.Upgrader
	rdb             *redis.Client
	wsClients       map[string][]*websocket.Conn
	wsMu            sync.RWMutex
}

func NewTelemetryHandler(
	ts *services.TelemetryService,
	gs *services.GeofenceService,
	vhs *services.VehicleHealthService,
	upgrader websocket.Upgrader,
	rdb *redis.Client,
) *TelemetryHandler {
	return &TelemetryHandler{
		telemetrySvc:    ts,
		geofenceSvc:     gs,
		vehicleHealthSvc: vhs,
		upgrader:        upgrader,
		rdb:             rdb,
		wsClients:       make(map[string][]*websocket.Conn),
	}
}

func (h *TelemetryHandler) IngestTelemetry(w http.ResponseWriter, r *http.Request) {
	var payload models.TelemetryPayload
	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
		http.Error(w, `{"error":"invalid payload"}`, http.StatusBadRequest)
		return
	}

	payload.RecordedAt = time.Now().UTC()

	ctx := r.Context()

	if err := h.telemetrySvc.ProcessTelemetry(ctx, &payload); err != nil {
		log.Printf("Error processing telemetry for vehicle %s: %v", payload.VehicleID, err)
		http.Error(w, `{"error":"processing failed"}`, http.StatusInternalServerError)
		return
	}

	go func() {
		geofenceAlerts := h.geofenceSvc.CheckGeofenceViolations(context.Background(), &payload)
		for _, alert := range geofenceAlerts {
			log.Printf("Geofence alert for vehicle %s: %s", payload.VehicleID, alert.AlertType)
		}

		healthAlerts := h.vehicleHealthSvc.AnalyzeVehicleHealth(context.Background(), &payload)
		for _, alert := range healthAlerts {
			log.Printf("Vehicle health alert for %s: %s", payload.VehicleID, alert)
		}
	}()

	h.broadcastToSubscribers(payload.VehicleID, payload)
	if payload.RideID != "" {
		h.broadcastToSubscribers("ride:"+payload.RideID, payload)
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusAccepted)
	json.NewEncoder(w).Encode(map[string]string{"status": "accepted"})
}

func (h *TelemetryHandler) GetLatestTelemetry(w http.ResponseWriter, r *http.Request) {
	vehicleID := mux.Vars(r)["vehicleId"]

	ctx := r.Context()
	cacheKey := fmt.Sprintf("telemetry:latest:%s", vehicleID)

	cached, err := h.rdb.Get(ctx, cacheKey).Result()
	if err == nil {
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("X-Cache", "HIT")
		fmt.Fprintln(w, cached)
		return
	}

	telemetry, err := h.telemetrySvc.GetLatestTelemetry(ctx, vehicleID)
	if err != nil {
		http.Error(w, `{"error":"not found"}`, http.StatusNotFound)
		return
	}

	responseBytes, _ := json.Marshal(telemetry)
	h.rdb.Set(ctx, cacheKey, string(responseBytes), 5*time.Second)

	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("X-Cache", "MISS")
	w.Write(responseBytes)
}

func (h *TelemetryHandler) GetNearbyVehicles(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	lat, _ := strconv.ParseFloat(q.Get("lat"), 64)
	lng, _ := strconv.ParseFloat(q.Get("lng"), 64)
	radius, _ := strconv.ParseFloat(q.Get("radius"), 64)
	if radius == 0 {
		radius = 5.0
	}
	category := q.Get("category")

	vehicles, err := h.telemetrySvc.GetNearbyVehicles(r.Context(), lat, lng, radius, category)
	if err != nil {
		http.Error(w, `{"error":"internal error"}`, http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"vehicles": vehicles,
		"count":    len(vehicles),
	})
}

func (h *TelemetryHandler) GetTelemetryHistory(w http.ResponseWriter, r *http.Request) {
	vehicleID := mux.Vars(r)["vehicleId"]
	q := r.URL.Query()

	from := q.Get("from")
	to := q.Get("to")
	limit, _ := strconv.Atoi(q.Get("limit"))
	if limit == 0 || limit > 1000 {
		limit = 100
	}

	history, err := h.telemetrySvc.GetTelemetryHistory(r.Context(), vehicleID, from, to, limit)
	if err != nil {
		http.Error(w, `{"error":"failed to fetch history"}`, http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"vehicleId": vehicleID,
		"history":   history,
		"count":     len(history),
	})
}

func (h *TelemetryHandler) GetRidePath(w http.ResponseWriter, r *http.Request) {
	rideID := mux.Vars(r)["rideId"]

	path, err := h.telemetrySvc.GetRidePath(r.Context(), rideID)
	if err != nil {
		http.Error(w, `{"error":"not found"}`, http.StatusNotFound)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"rideId":  rideID,
		"path":    path,
		"pointCount": len(path),
	})
}

func (h *TelemetryHandler) VehicleWebSocket(w http.ResponseWriter, r *http.Request) {
	vehicleID := mux.Vars(r)["vehicleId"]

	conn, err := h.upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("WebSocket upgrade error: %v", err)
		return
	}

	h.registerWSClient(vehicleID, conn)

	latest, _ := h.telemetrySvc.GetLatestTelemetry(r.Context(), vehicleID)
	if latest != nil {
		conn.WriteJSON(latest)
	}

	go func() {
		defer func() {
			h.unregisterWSClient(vehicleID, conn)
			conn.Close()
		}()
		for {
			_, _, err := conn.ReadMessage()
			if err != nil {
				break
			}
		}
	}()
}

func (h *TelemetryHandler) RideTrackingWebSocket(w http.ResponseWriter, r *http.Request) {
	rideID := mux.Vars(r)["rideId"]
	key := "ride:" + rideID

	conn, err := h.upgrader.Upgrade(w, r, nil)
	if err != nil {
		return
	}

	h.registerWSClient(key, conn)

	go func() {
		defer func() {
			h.unregisterWSClient(key, conn)
			conn.Close()
		}()
		for {
			_, _, err := conn.ReadMessage()
			if err != nil {
				break
			}
		}
	}()
}

func (h *TelemetryHandler) HandleKafkaMessage(topic string, message []byte) {
	switch topic {
	case "iot.vehicle_telemetry":
		var payload models.TelemetryPayload
		if err := json.Unmarshal(message, &payload); err != nil {
			log.Printf("Failed to parse telemetry message: %v", err)
			return
		}
		if err := h.telemetrySvc.ProcessTelemetry(context.Background(), &payload); err != nil {
			log.Printf("Failed to process Kafka telemetry: %v", err)
		}
		h.broadcastToSubscribers(payload.VehicleID, payload)
	}
}

func (h *TelemetryHandler) registerWSClient(key string, conn *websocket.Conn) {
	h.wsMu.Lock()
	defer h.wsMu.Unlock()
	h.wsClients[key] = append(h.wsClients[key], conn)
}

func (h *TelemetryHandler) unregisterWSClient(key string, conn *websocket.Conn) {
	h.wsMu.Lock()
	defer h.wsMu.Unlock()
	clients := h.wsClients[key]
	for i, c := range clients {
		if c == conn {
			h.wsClients[key] = append(clients[:i], clients[i+1:]...)
			break
		}
	}
}

func (h *TelemetryHandler) broadcastToSubscribers(key string, data interface{}) {
	h.wsMu.RLock()
	clients := h.wsClients[key]
	h.wsMu.RUnlock()

	for _, conn := range clients {
		if err := conn.WriteJSON(data); err != nil {
			log.Printf("WebSocket write error: %v", err)
		}
	}
}

