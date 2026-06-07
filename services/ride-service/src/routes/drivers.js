const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { listAvailableDrivers, getDriverProfile } = require('../services/driver.service');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  const drivers = await listAvailableDrivers();
  return res.json({ drivers });
});

router.get('/:id', requireAuth, async (req, res) => {
  const driver = await getDriverProfile(req.params.id);
  if (!driver) {
    return res.status(404).json({ error: 'Driver not found.' });
  }
  return res.json({ driver });
});

module.exports = router;
