package services

import (
	"context"
	"encoding/json"
	"fmt"
	"math"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/PUSHAPKA/telemetry-service/internal/kafka"
	"github.com/PUSHAPKA/telemetry-service/internal/models"
	"github.com/redis/go-redis/v9"
)

type TelemetryService struct {
	db    *pgxpool.Pool
	rdb   *redis.Client
	kafka *kafka.Producer
}

func NewTelemetryService(db *pgxpool.Pool, rdb *redis.Client, k *kafka.Producer) *TelemetryService {
	return &TelemetryService{db: db, rdb: rdb, kafka: k}
}

func (s *TelemetryService) ProcessTelemetry(ctx context.Context, payload *models.TelemetryPayload) error {
	_, err := s.db.Exec(ctx,
		`INSERT INTO vehicle_telemetry (
			vehicle_id, ride_id, location, heading, speed_kmh, altitude_m, accuracy_m,
			fuel_percent, battery_percent, engine_temp_c, rpm, odometer_km,
			engine_on, door_locked, ac_on, gps_signal, network_type, diagnostics, alerts, recorded_at
		) VALUES (
			$1, $2, ST_SetSRID(ST_MakePoint($3, $4), 4326), $5, $6, $7, $8,
			$9, $10, $11, $12, $13,
			$14, $15, $16, $17, $18, $19, $20, $21
		)`,
		payload.VehicleID,
		nullableString(payload.RideID),
		payload.Longitude, payload.Latitude,
		payload.Heading, payload.SpeedKmh, payload.AltitudeM, payload.AccuracyM,
		payload.FuelPercent, payload.BatteryPercent, payload.EngineTempC, payload.RPM, payload.OdometerKm,
		payload.EngineOn, payload.DoorLocked, payload.ACOn,
		payload.GPSSignal, payload.NetworkType,
		jsonOrNull(payload.Diagnostics), jsonOrNull(payload.Alerts),
		payload.RecordedAt,
	)
	if err != nil {
		return fmt.Errorf("insert telemetry: %w", err)
	}

	// Update vehicle's current location in the main vehicles table
	_, _ = s.db.Exec(ctx,
		`UPDATE vehicles SET
			current_location = ST_SetSRID(ST_MakePoint($1, $2), 4326),
			last_location_at = $3,
			current_fuel_percent = $4,
			current_battery_percent = $5,
			odometer_km = $6
		 WHERE id = $7`,
		payload.Longitude, payload.Latitude, payload.RecordedAt,
		payload.FuelPercent, payload.BatteryPercent, payload.OdometerKm,
		payload.VehicleID,
	)

	// Cache latest telemetry
	cacheKey := fmt.Sprintf("telemetry:latest:%s", payload.VehicleID)
	data, _ := json.Marshal(payload)
	s.rdb.Set(ctx, cacheKey, string(data), 30*time.Second)

	// Check critical conditions
	s.checkCriticalAlerts(ctx, payload)

	return nil
}

func (s *TelemetryService) GetLatestTelemetry(ctx context.Context, vehicleID string) (*models.TelemetryPayload, error) {
	var result models.TelemetryPayload

	err := s.db.QueryRow(ctx,
		`SELECT
			vehicle_id,
			COALESCE(ride_id::text, '') as ride_id,
			ST_X(location) as longitude,
			ST_Y(location) as latitude,
			heading, speed_kmh, altitude_m, accuracy_m,
			fuel_percent, battery_percent, engine_temp_c, rpm, odometer_km,
			engine_on, door_locked, ac_on, gps_signal, network_type, recorded_at
		 FROM vehicle_telemetry
		 WHERE vehicle_id = $1
		 ORDER BY recorded_at DESC
		 LIMIT 1`,
		vehicleID,
	).Scan(
		&result.VehicleID, &result.RideID,
		&result.Longitude, &result.Latitude,
		&result.Heading, &result.SpeedKmh, &result.AltitudeM, &result.AccuracyM,
		&result.FuelPercent, &result.BatteryPercent, &result.EngineTempC, &result.RPM, &result.OdometerKm,
		&result.EngineOn, &result.DoorLocked, &result.ACOn,
		&result.GPSSignal, &result.NetworkType, &result.RecordedAt,
	)
	if err != nil {
		return nil, err
	}

	return &result, nil
}

func (s *TelemetryService) GetTelemetryHistory(ctx context.Context, vehicleID, from, to string, limit int) ([]models.TelemetryPayload, error) {
	fromTime, _ := time.Parse(time.RFC3339, from)
	toTime, _ := time.Parse(time.RFC3339, to)
	if toTime.IsZero() {
		toTime = time.Now()
	}
	if fromTime.IsZero() {
		fromTime = toTime.Add(-24 * time.Hour)
	}

	rows, err := s.db.Query(ctx,
		`SELECT
			vehicle_id,
			COALESCE(ride_id::text, '') as ride_id,
			ST_X(location) as longitude,
			ST_Y(location) as latitude,
			heading, speed_kmh, recorded_at
		 FROM vehicle_telemetry
		 WHERE vehicle_id = $1
		   AND recorded_at BETWEEN $2 AND $3
		 ORDER BY recorded_at ASC
		 LIMIT $4`,
		vehicleID, fromTime, toTime, limit,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var results []models.TelemetryPayload
	for rows.Next() {
		var t models.TelemetryPayload
		if err := rows.Scan(&t.VehicleID, &t.RideID, &t.Longitude, &t.Latitude, &t.Heading, &t.SpeedKmh, &t.RecordedAt); err != nil {
			continue
		}
		results = append(results, t)
	}

	return results, nil
}

func (s *TelemetryService) GetRidePath(ctx context.Context, rideID string) ([]models.LatLng, error) {
	rows, err := s.db.Query(ctx,
		`SELECT ST_X(location) as lng, ST_Y(location) as lat, speed_kmh, recorded_at
		 FROM vehicle_telemetry
		 WHERE ride_id = $1
		 ORDER BY recorded_at ASC`,
		rideID,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var path []models.LatLng
	for rows.Next() {
		var p models.LatLng
		var speed float64
		var recordedAt time.Time
		if err := rows.Scan(&p.Lng, &p.Lat, &speed, &recordedAt); err != nil {
			continue
		}
		p.Speed = speed
		p.Timestamp = recordedAt
		path = append(path, p)
	}

	return path, nil
}

func (s *TelemetryService) GetNearbyVehicles(ctx context.Context, lat, lng, radiusKm float64, category string) ([]models.NearbyVehicle, error) {
	categoryFilter := ""
	args := []interface{}{lng, lat, radiusKm * 1000}
	if category != "" {
		categoryFilter = " AND v.category = $4"
		args = append(args, category)
	}

	rows, err := s.db.Query(ctx,
		fmt.Sprintf(`SELECT
			v.id, v.make, v.model, v.color, v.category,
			ST_X(v.current_location) as lng,
			ST_Y(v.current_location) as lat,
			ST_Distance(v.current_location::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography) / 1000 AS distance_km,
			dp.id as driver_id, dp.acceptance_rate,
			tp.rating
		 FROM vehicles v
		 LEFT JOIN driver_profiles dp ON dp.active_vehicle_id = v.id
		 LEFT JOIN trust_profiles tp ON tp.user_id = dp.user_id
		 WHERE v.status = 'active'
		   AND dp.status = 'available'
		   AND dp.is_online = true
		   AND ST_DWithin(v.current_location::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, $3)
		   %s
		 ORDER BY distance_km ASC
		 LIMIT 20`, categoryFilter),
		args...,
	)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var vehicles []models.NearbyVehicle
	for rows.Next() {
		var v models.NearbyVehicle
		if err := rows.Scan(&v.ID, &v.Make, &v.Model, &v.Color, &v.Category, &v.Lng, &v.Lat, &v.DistanceKm, &v.DriverID, &v.AcceptanceRate, &v.Rating); err != nil {
			continue
		}
		v.EstimatedArrivalMin = estimateArrival(v.DistanceKm)
		vehicles = append(vehicles, v)
	}

	return vehicles, nil
}

func (s *TelemetryService) checkCriticalAlerts(ctx context.Context, payload *models.TelemetryPayload) {
	// Battery/fuel critical
	if payload.BatteryPercent > 0 && payload.BatteryPercent < 10 {
		s.kafka.Emit("vehicle.alert.low_battery", map[string]interface{}{
			"vehicleId":       payload.VehicleID,
			"rideId":          payload.RideID,
			"batteryPercent":  payload.BatteryPercent,
			"location":        map[string]float64{"lat": payload.Latitude, "lng": payload.Longitude},
			"timestamp":       payload.RecordedAt,
		})
	}

	if payload.FuelPercent > 0 && payload.FuelPercent < 10 {
		s.kafka.Emit("vehicle.alert.low_fuel", map[string]interface{}{
			"vehicleId": payload.VehicleID,
			"fuelPercent": payload.FuelPercent,
		})
	}

	// Engine overheat
	if payload.EngineTempC > 110 {
		s.kafka.Emit("vehicle.alert.engine_overheat", map[string]interface{}{
			"vehicleId":    payload.VehicleID,
			"rideId":       payload.RideID,
			"engineTempC":  payload.EngineTempC,
			"timestamp":    payload.RecordedAt,
		})
	}

	// Speeding
	if payload.SpeedKmh > 120 {
		s.kafka.Emit("vehicle.alert.speeding", map[string]interface{}{
			"vehicleId": payload.VehicleID,
			"rideId":    payload.RideID,
			"speedKmh":  payload.SpeedKmh,
			"location":  map[string]float64{"lat": payload.Latitude, "lng": payload.Longitude},
		})
	}
}

func estimateArrival(distanceKm float64) int {
	avgSpeedKmh := 25.0
	minutes := (distanceKm / avgSpeedKmh) * 60
	return int(math.Ceil(minutes))
}

func nullableString(s string) interface{} {
	if s == "" {
		return nil
	}
	return s
}

func jsonOrNull(v interface{}) interface{} {
	if v == nil {
		return nil
	}
	b, err := json.Marshal(v)
	if err != nil {
		return nil
	}
	return string(b)
}

