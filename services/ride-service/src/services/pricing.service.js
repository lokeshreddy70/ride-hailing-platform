const EARTH_RADIUS_KM = 6371;

function getDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (value) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

function calculateFare(distanceKm, durationMin, demandMultiplier = 1.0, serviceLevel = 'standard') {
  const baseFare = 45;
  const perKm = 14;
  const perMinute = 2.8;
  const servicePremium = serviceLevel === 'premium' ? 1.35 : 1;
  const subtotal = baseFare + distanceKm * perKm + durationMin * perMinute;
  const surge = Math.max(1, demandMultiplier);

  const fee = Math.round(subtotal * surge * servicePremium);
  return {
    distanceKm: Number(distanceKm.toFixed(2)),
    durationMin: Math.ceil(durationMin),
    demandMultiplier: Number(surge.toFixed(2)),
    totalFare: fee,
    breakdown: {
      baseFare,
      distanceCharge: Number((distanceKm * perKm).toFixed(2)),
      timeCharge: Number((durationMin * perMinute).toFixed(2)),
      servicePremium: Number(servicePremium.toFixed(2)),
      surgeMultiplier: Number(surge.toFixed(2)),
    },
  };
}

function estimateTrip(pickupLat, pickupLng, dropoffLat, dropoffLng, passengers = 1, serviceLevel = 'standard') {
  const distanceKm = getDistanceKm(pickupLat, pickupLng, dropoffLat, dropoffLng);
  const durationMin = Math.max(5, distanceKm * 3 + 5);
  const demandMultiplier = Math.min(2.4, 1 + Math.max(0, passengers - 1) * 0.12);
  return calculateFare(distanceKm, durationMin, demandMultiplier, serviceLevel);
}

module.exports = {
  estimateTrip,
};
