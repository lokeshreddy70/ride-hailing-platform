const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const app = express();
const JWT_SECRET = process.env.JWT_SECRET || 'nexora_local_jwt_secret';
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000').split(',').map((origin) => origin.trim()).filter(Boolean);

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function createToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: '8h' },
  );
}

function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  const token = authHeader.slice(7);
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

function safeUser(user) {
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

const users = [
  { id: 'admin-1', email: 'admin@nexora.com', name: 'Aria Nova', role: 'admin', passwordHash: hashPassword('SecurePass123!') },
  { id: 'customer-1', email: 'rider@nexora.com', name: 'Maya Reed', role: 'customer', passwordHash: hashPassword('RideNow1!') },
  { id: 'driver-1', email: 'driver@nexora.com', name: 'Noah Chen', role: 'driver', passwordHash: hashPassword('DriveNow1!') },
];

const drivers = [
  { id: 'driver-001', name: 'Ava Lopez', status: 'online', vehicle: 'Sedan', rating: 4.9 },
  { id: 'driver-002', name: 'Milo Chen', status: 'on-trip', vehicle: 'SUV', rating: 4.8 },
  { id: 'driver-003', name: 'Noah Patel', status: 'idle', vehicle: 'Hatchback', rating: 4.7 },
];

const rides = [
  { id: 'ride-001', userId: 'customer-1', pickup: 'Downtown', dropoff: 'Airport', status: 'active', etaMinutes: 10, driver: 'Ava Lopez', fare: 180, createdAt: new Date().toISOString() },
  { id: 'ride-002', userId: 'customer-1', pickup: 'Midtown', dropoff: 'Central Station', status: 'completed', etaMinutes: 0, driver: 'Milo Chen', fare: 120, createdAt: new Date(Date.now() - 3600000).toISOString() },
];

const bookings = [
  { id: 'booking-1001', userId: 'customer-1', pickup: 'Downtown Hub', destination: 'Airport', status: 'confirmed', etaMinutes: 12, createdAt: new Date().toISOString() },
];

app.use(express.json());
app.use(cors({ origin: (origin, callback) => {
  if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
    return callback(null, true);
  }
  callback(new Error('CORS policy does not allow this origin.'));
}, credentials: true }));

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = users.find((entry) => entry.email.toLowerCase() === email.toLowerCase());
  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  const token = createToken(user);
  return res.json({ token, user: safeUser(user) });
});

app.get('/api/auth/me', verifyToken, (req, res) => {
  const user = users.find((entry) => entry.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }
  return res.json({ user: safeUser(user) });
});

app.get('/api/health', (_req, res) => {
  return res.json({ status: 'ok', uptimeSeconds: process.uptime(), activeRides: rides.filter((ride) => ride.status === 'active').length, queuedBookings: bookings.length });
});

app.get('/api/rides', verifyToken, (req, res) => {
  if (req.user.role === 'admin') {
    return res.json({ rides });
  }
  const userRides = rides.filter((ride) => ride.userId === req.user.id);
  return res.json({ rides: userRides });
});

app.get('/api/drivers', verifyToken, (_req, res) => {
  return res.json({ drivers });
});

app.get('/api/bookings', verifyToken, (req, res) => {
  if (req.user.role === 'customer') {
    const customerBookings = bookings.filter((booking) => booking.userId === req.user.id);
    return res.json({ bookings: customerBookings });
  }
  return res.json({ bookings });
});

app.post('/api/book', verifyToken, (req, res) => {
  const { pickup, destination } = req.body;
  if (!pickup || !destination) {
    return res.status(400).json({ error: 'Pickup and destination are required.' });
  }

  const user = users.find((entry) => entry.id === req.user.id);
  const booking = {
    id: `booking-${Date.now()}`,
    userId: user.id,
    pickup,
    destination,
    status: 'confirmed',
    etaMinutes: Math.floor(8 + Math.random() * 12),
    createdAt: new Date().toISOString(),
  };

  bookings.unshift(booking);
  rides.unshift({ id: `ride-${Date.now()}`, userId: user.id, pickup, dropoff: destination, status: 'active', etaMinutes: booking.etaMinutes, driver: drivers.find((driver) => driver.status === 'online')?.name || 'TBD', fare: 160, createdAt: new Date().toISOString() });
  return res.status(201).json({ booking });
});

app.all('/api/*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

module.exports = app;
