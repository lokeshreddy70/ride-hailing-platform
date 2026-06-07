const { query } = require('./db');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

async function migrateSchema() {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'customer', 'driver')),
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE,
      user_agent TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      expires_at TIMESTAMPTZ NOT NULL
    );

    CREATE TABLE IF NOT EXISTS driver_profiles (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      rating NUMERIC(3,2) NOT NULL DEFAULT 5.0,
      acceptance_rate NUMERIC(5,2) NOT NULL DEFAULT 80.0,
      is_online BOOLEAN NOT NULL DEFAULT FALSE,
      status TEXT NOT NULL DEFAULT 'idle',
      current_location_lat NUMERIC(10,6),
      current_location_lng NUMERIC(10,6),
      active_vehicle_id UUID,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS vehicles (
      id UUID PRIMARY KEY,
      driver_id UUID NOT NULL REFERENCES driver_profiles(id) ON DELETE CASCADE,
      make TEXT NOT NULL,
      model TEXT NOT NULL,
      license_plate TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL CHECK (category IN ('sedan', 'suv', 'premium', 'bike')),
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS rides (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      driver_id UUID REFERENCES driver_profiles(id),
      pickup_address TEXT NOT NULL,
      dropoff_address TEXT NOT NULL,
      pickup_lat NUMERIC(10,6) NOT NULL,
      pickup_lng NUMERIC(10,6) NOT NULL,
      dropoff_lat NUMERIC(10,6) NOT NULL,
      dropoff_lng NUMERIC(10,6) NOT NULL,
      service_level TEXT NOT NULL CHECK (service_level IN ('standard', 'premium', 'eco')),
      distance_km NUMERIC(8,2) NOT NULL,
      duration_min INTEGER NOT NULL,
      fare_cents INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('searching', 'assigned', 'active', 'completed', 'cancelled')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS payments (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      ride_id UUID REFERENCES rides(id),
      amount_cents INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      method TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS wallet_accounts (
      user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      balance_cents BIGINT NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      subject TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('open', 'pending', 'resolved', 'closed')),
      priority TEXT NOT NULL CHECK (priority IN ('low', 'medium', 'high')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id UUID PRIMARY KEY,
      user_id UUID REFERENCES users(id),
      action TEXT NOT NULL,
      resource TEXT,
      resource_id UUID,
      metadata JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

async function seedAdmin() {
  const { rows } = await query('SELECT id FROM users WHERE email = $1', ['admin@nexora.com']);
  if (rows.length > 0) {
    return;
  }
  const passwordHash = await bcrypt.hash('SecurePass123!', 12);
  const id = uuidv4();
  await query(
    'INSERT INTO users (id, email, name, role, password_hash, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, NOW(), NOW())',
    [id, 'admin@nexora.com', 'Ari Nova', 'admin', passwordHash],
  );
  await query('INSERT INTO wallet_accounts (user_id, balance_cents) VALUES ($1, 0)', [id]);
}

module.exports = {
  migrateSchema,
  seedAdmin,
};
