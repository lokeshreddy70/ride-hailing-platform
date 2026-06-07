const express = require('express');
const { body, validationResult } = require('express-validator');
const { requireAuth } = require('../middleware/auth');
const { createRide, listRidesForUser, listActiveRides, getRideById } = require('../services/ride.service');
const { estimateTrip } = require('../services/pricing.service');

const router = express.Router();

router.post(
  '/estimate',
  requireAuth,
  [
    body('pickupLat').isFloat().withMessage('Pickup latitude is required.'),
    body('pickupLng').isFloat().withMessage('Pickup longitude is required.'),
    body('dropoffLat').isFloat().withMessage('Dropoff latitude is required.'),
    body('dropoffLng').isFloat().withMessage('Dropoff longitude is required.'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }
    const estimate = estimateTrip(req.body.pickupLat, req.body.pickupLng, req.body.dropoffLat, req.body.dropoffLng, req.body.passengers || 1, req.body.serviceLevel || 'standard');
    return res.json({ estimate });
  },
);

router.post(
  '/book',
  requireAuth,
  [
    body('pickup').isString().trim().notEmpty(),
    body('dropoff').isString().trim().notEmpty(),
    body('pickupLat').isFloat(),
    body('pickupLng').isFloat(),
    body('dropoffLat').isFloat(),
    body('dropoffLng').isFloat(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }
    const booking = await createRide({
      userId: req.user.id,
      pickup: req.body.pickup,
      dropoff: req.body.dropoff,
      pickupLat: Number(req.body.pickupLat),
      pickupLng: Number(req.body.pickupLng),
      dropoffLat: Number(req.body.dropoffLat),
      dropoffLng: Number(req.body.dropoffLng),
      serviceLevel: req.body.serviceLevel || 'standard',
    });
    return res.status(201).json({ booking });
  },
);

router.get('/', requireAuth, async (req, res) => {
  if (req.user.role === 'admin') {
    const activeRides = await listActiveRides();
    return res.json({ activeRides });
  }
  const rides = await listRidesForUser(req.user.id);
  return res.json({ rides });
});

router.get('/:id', requireAuth, async (req, res) => {
  const ride = await getRideById(req.params.id);
  if (!ride) {
    return res.status(404).json({ error: 'Ride not found.' });
  }
  if (req.user.role !== 'admin' && ride.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden.' });
  }
  return res.json({ ride });
});

module.exports = router;
