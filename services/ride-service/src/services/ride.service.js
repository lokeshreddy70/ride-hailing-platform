const { query } = require('../lib/db');
const { estimateTrip } = require('./pricing.service');
const { v4: uuidv4 } = require('uuid');

async function createRide({ userId, pickup, dropoff, pickupLat, pickupLng, dropoffLat, dropoffLng, serviceLevel }) {
  const estimate = estimateTrip(pickupLat, pickupLng, dropoffLat, dropoffLng, 1, serviceLevel);
  const rideId = uuidv4();
  await query(
    `INSERT INTO rides (id, user_id, pickup_address, dropoff_address, pickup_lat, pickup_lng, dropoff_lat, dropoff_lng, service_level, distance_km, duration_min, fare_cents, status, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'searching', NOW(), NOW())`,
    [
      rideId,
      userId,
      pickup,
      dropoff,
      pickupLat,
      pickupLng,
      dropoffLat,
      dropoffLng,
      serviceLevel,
      estimate.distanceKm,
      estimate.durationMin,
      estimate.totalFare * 100,
    ],
  );
  return { id: rideId, ...estimate };
}

async function getRideById(rideId) {
  const result = await query('SELECT * FROM rides WHERE id = $1', [rideId]);
  return result.rows[0] || null;
}

async function listRidesForUser(userId) {
  const result = await query(
    'SELECT id, pickup_address, dropoff_address, status, service_level, distance_km, duration_min, fare_cents, created_at FROM rides WHERE user_id = $1 ORDER BY created_at DESC',
    [userId],
  );
  return result.rows.map((row) => ({ ...row, fare: row.fare_cents / 100 }));
}

async function listActiveRides() {
  const result = await query(
    "SELECT id, user_id, pickup_address, dropoff_address, status, service_level, distance_km, duration_min, fare_cents, created_at FROM rides WHERE status IN ('searching', 'assigned', 'active') ORDER BY created_at DESC",
  );
  return result.rows.map((row) => ({ ...row, fare: row.fare_cents / 100 }));
}

module.exports = {
  createRide,
  getRideById,
  listRidesForUser,
  listActiveRides,
};
