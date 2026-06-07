const express = require('express');
const { query } = require('../lib/db');
const { client: redisClient } = require('../lib/redis');

const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const dbStatus = await query('SELECT 1');
    const redisStatus = redisClient.isOpen ? 'connected' : 'disconnected';
    return res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      postgres: dbStatus.rowCount === 1 ? 'connected' : 'unknown',
      redis: redisStatus,
    });
  } catch (error) {
    return res.status(500).json({ status: 'error', error: error.message });
  }
});

module.exports = router;
