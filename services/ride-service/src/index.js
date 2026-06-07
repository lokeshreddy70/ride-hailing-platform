const express = require('express');
const cors = require('cors');
const { connectRedis } = require('./lib/redis');
const { migrateSchema, seedAdmin } = require('./lib/setup');
const { port, allowedOrigins, nodeEnv } = require('./config');
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const ridesRoutes = require('./routes/rides');
const driversRoutes = require('./routes/drivers');
const healthRoutes = require('./routes/health');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.length === 0 ||
        allowedOrigins.includes(origin) ||
        process.env.NODE_ENV === 'production'
      ) {
        return callback(null, true);
      }
      return callback(new Error('CORS policy does not allow this origin.'));
    },
    credentials: true,
  }),
);

app.use((req, res, next) => {
  res.setHeader('X-Powered-By', 'Nexora Ride Service');
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/rides', ridesRoutes);
app.use('/api/drivers', driversRoutes);
app.use('/api/health', healthRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

app.use((error, req, res, next) => {
  console.error('Unhandled error', error);
  res.status(500).json({ error: 'An unexpected error occurred.' });
  next();
});

async function start() {
  try {
    await connectRedis();
    await migrateSchema();
    await seedAdmin();

    if (process.env.VERCEL) {
      console.log('Running ride-service in serverless mode.');
      return;
    }

    app.listen(port, () => {
      console.log(`NEXORA ride-service listening on port ${port} in ${nodeEnv} mode`);
    });
  } catch (error) {
    console.error('Failed to start ride-service', error);
    process.exit(1);
  }
}

start();

module.exports = app;
