const express = require('express');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 3003;
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(express.json());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('CORS policy does not allow this origin.'));
      }
    },
  })
);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', uptimeSeconds: process.uptime() });
});

app.get('/api/rides', (_req, res) => {
  res.json({
    rides: [
      { id: 'ride-001', status: 'active', from: 'Downtown', to: 'Airport', etaMinutes: 10 },
      { id: 'ride-002', status: 'completed', from: 'Midtown', to: 'Central Station', etaMinutes: 0 },
    ],
  });
});

app.get('/api/drivers', (_req, res) => {
  res.json({
    drivers: [
      { id: 'driver-001', name: 'Ava Lopez', status: 'online', vehicle: 'Sedan' },
      { id: 'driver-002', name: 'Milo Chen', status: 'offline', vehicle: 'SUV' },
    ],
  });
});

app.post('/api/book', (req, res) => {
  const { pickup, destination } = req.body;
  res.status(201).json({
    bookingId: `booking-${Date.now()}`,
    pickup,
    destination,
    status: 'confirmed',
  });
});

app.listen(port, () => {
  console.log(`NEXORA ride-service stub listening on port ${port}`);
});
