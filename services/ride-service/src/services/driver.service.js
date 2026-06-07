const { query } = require('../lib/db');

async function listAvailableDrivers() {
  const result = await query(
    `SELECT dp.id, dp.user_id, dp.rating, dp.acceptance_rate, dp.current_location_lat, dp.current_location_lng, v.make, v.model, v.license_plate, dp.status
     FROM driver_profiles dp
     JOIN vehicles v ON v.id = dp.active_vehicle_id
     WHERE dp.is_online = TRUE AND dp.status = 'available' AND v.status = 'active'
     ORDER BY dp.rating DESC`,
  );
  return result.rows;
}

async function getDriverProfile(driverId) {
  const result = await query(
    `SELECT dp.id, dp.user_id, dp.rating, dp.acceptance_rate, dp.current_location_lat, dp.current_location_lng, dp.status, dp.is_online, v.make, v.model, v.license_plate, v.category
     FROM driver_profiles dp
     JOIN vehicles v ON v.id = dp.active_vehicle_id
     WHERE dp.id = $1`,
    [driverId],
  );
  return result.rows[0] || null;
}

module.exports = {
  listAvailableDrivers,
  getDriverProfile,
};
