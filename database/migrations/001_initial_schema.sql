-- PUSHAPKA Platform — Initial Database Schema
-- PostgreSQL 16 + PostGIS
-- Migration: 001_initial_schema

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "btree_gist";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE user_role AS ENUM ('customer', 'driver', 'fleet_owner', 'admin', 'super_admin', 'support', 'finance');
CREATE TYPE user_status AS ENUM ('pending', 'active', 'suspended', 'banned', 'deleted');
CREATE TYPE kyc_status AS ENUM ('not_submitted', 'pending', 'under_review', 'approved', 'rejected', 'expired');
CREATE TYPE gender AS ENUM ('male', 'female', 'non_binary', 'prefer_not_to_say');

CREATE TYPE driver_status AS ENUM ('offline', 'available', 'on_trip', 'on_break', 'suspended');
CREATE TYPE vehicle_category AS ENUM ('economy', 'standard', 'premium', 'luxury', 'ev', 'bike', 'ev_scooter', 'suv', 'van', 'autonomous');
CREATE TYPE vehicle_status AS ENUM ('active', 'inactive', 'maintenance', 'retired', 'stolen');
CREATE TYPE fuel_type AS ENUM ('petrol', 'diesel', 'electric', 'hybrid', 'cng', 'hydrogen');

CREATE TYPE ride_status AS ENUM ('searching', 'driver_assigned', 'driver_arriving', 'in_progress', 'completed', 'cancelled', 'failed', 'scheduled');
CREATE TYPE ride_type AS ENUM ('standard', 'premium', 'luxury', 'ev', 'bike', 'shared', 'corporate', 'airport', 'self_drive', 'scheduled');
CREATE TYPE cancellation_reason AS ENUM ('user_cancelled', 'driver_cancelled', 'no_driver_found', 'payment_failed', 'emergency', 'system_cancelled');

CREATE TYPE payment_method AS ENUM ('wallet', 'card', 'upi', 'net_banking', 'cash', 'corporate_account', 'subscription');
CREATE TYPE payment_status AS ENUM ('pending', 'processing', 'completed', 'failed', 'refunded', 'partially_refunded', 'disputed');
CREATE TYPE transaction_type AS ENUM ('ride_payment', 'wallet_topup', 'refund', 'payout', 'subscription', 'penalty', 'bonus', 'referral', 'cashback');
CREATE TYPE currency AS ENUM ('INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'AUD');

CREATE TYPE subscription_plan AS ENUM ('pushpaka_lite', 'pushpaka_pro', 'pushpaka_elite', 'pushpaka_corporate');
CREATE TYPE subscription_status AS ENUM ('active', 'paused', 'cancelled', 'expired', 'pending_payment');

CREATE TYPE safety_alert_type AS ENUM ('scream_detected', 'crash_detected', 'route_deviation', 'unusual_stop', 'speed_violation', 'driver_fatigue', 'sos_triggered', 'geofence_breach', 'gps_tampering', 'phone_usage');
CREATE TYPE safety_alert_severity AS ENUM ('info', 'warning', 'critical', 'emergency');
CREATE TYPE safety_alert_status AS ENUM ('open', 'acknowledged', 'resolved', 'false_positive', 'escalated');

CREATE TYPE incident_type AS ENUM ('accident', 'harassment', 'theft', 'vehicle_damage', 'route_deviation', 'payment_dispute', 'behavior_complaint', 'safety_concern');

CREATE TYPE notification_type AS ENUM ('push', 'sms', 'email', 'in_app', 'whatsapp');
CREATE TYPE notification_status AS ENUM ('pending', 'sent', 'delivered', 'failed', 'read');

CREATE TYPE document_type AS ENUM ('national_id', 'passport', 'driving_license', 'vehicle_registration', 'insurance', 'permit', 'puc', 'selfie', 'bank_statement', 'address_proof');

CREATE TYPE support_ticket_status AS ENUM ('open', 'in_progress', 'waiting_user', 'waiting_internal', 'resolved', 'closed', 'escalated');
CREATE TYPE support_ticket_priority AS ENUM ('low', 'medium', 'high', 'critical', 'emergency');
CREATE TYPE support_category AS ENUM ('ride_issue', 'payment', 'account', 'safety', 'vehicle', 'driver_behavior', 'app_bug', 'kyc', 'subscription', 'other');

CREATE TYPE fraud_risk_level AS ENUM ('low', 'medium', 'high', 'critical', 'blocked');

CREATE TYPE self_drive_status AS ENUM ('searching', 'confirmed', 'vehicle_unlocked', 'in_progress', 'completed', 'cancelled', 'overdue');

-- ============================================================
-- CORE USERS
-- ============================================================

CREATE TABLE users (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role              user_role NOT NULL DEFAULT 'customer',
  status            user_status NOT NULL DEFAULT 'pending',
  phone             VARCHAR(20) UNIQUE,
  email             VARCHAR(255) UNIQUE,
  password_hash     VARCHAR(255),
  first_name        VARCHAR(100) NOT NULL,
  last_name         VARCHAR(100) NOT NULL,
  display_name      VARCHAR(200),
  avatar_url        TEXT,
  gender            gender,
  date_of_birth     DATE,
  language          VARCHAR(10) DEFAULT 'en',
  timezone          VARCHAR(50) DEFAULT 'UTC',
  referral_code     VARCHAR(20) UNIQUE DEFAULT upper(substr(md5(random()::text), 1, 8)),
  referred_by       UUID REFERENCES users(id),
  email_verified    BOOLEAN DEFAULT false,
  phone_verified    BOOLEAN DEFAULT false,
  mfa_enabled       BOOLEAN DEFAULT false,
  mfa_secret        TEXT,
  last_login_at     TIMESTAMPTZ,
  last_login_ip     INET,
  last_login_device TEXT,
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW(),
  deleted_at        TIMESTAMPTZ
);

CREATE INDEX idx_users_phone ON users(phone) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_email ON users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_status ON users(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_role ON users(role) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_referral_code ON users(referral_code);

-- ============================================================
-- DEVICE & SESSION MANAGEMENT
-- ============================================================

CREATE TABLE user_devices (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id         VARCHAR(255) NOT NULL,
  device_name       VARCHAR(255),
  device_type       VARCHAR(50),
  os                VARCHAR(50),
  os_version        VARCHAR(20),
  app_version       VARCHAR(20),
  fcm_token         TEXT,
  fingerprint_hash  VARCHAR(255),
  is_trusted        BOOLEAN DEFAULT false,
  is_rooted         BOOLEAN DEFAULT false,
  is_emulator       BOOLEAN DEFAULT false,
  last_seen_at      TIMESTAMPTZ,
  last_seen_ip      INET,
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, device_id)
);

CREATE INDEX idx_devices_user_id ON user_devices(user_id);
CREATE INDEX idx_devices_fcm_token ON user_devices(fcm_token) WHERE fcm_token IS NOT NULL;

CREATE TABLE user_sessions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id         UUID REFERENCES user_devices(id),
  refresh_token     VARCHAR(512) NOT NULL UNIQUE,
  token_hash        VARCHAR(255) NOT NULL,
  ip_address        INET,
  user_agent        TEXT,
  expires_at        TIMESTAMPTZ NOT NULL,
  revoked           BOOLEAN DEFAULT false,
  revoked_at        TIMESTAMPTZ,
  revoke_reason     VARCHAR(100),
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_sessions_token_hash ON user_sessions(token_hash);
CREATE INDEX idx_sessions_refresh_token ON user_sessions(refresh_token);
CREATE INDEX idx_sessions_expires_at ON user_sessions(expires_at);

-- ============================================================
-- KYC & IDENTITY VERIFICATION
-- ============================================================

CREATE TABLE kyc_submissions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status            kyc_status DEFAULT 'not_submitted',
  full_name         VARCHAR(255),
  national_id       VARCHAR(50),
  national_id_type  VARCHAR(50),
  date_of_birth     DATE,
  address           JSONB,
  selfie_url        TEXT,
  liveness_score    DECIMAL(5,4),
  face_match_score  DECIMAL(5,4),
  documents         JSONB DEFAULT '[]',
  provider          VARCHAR(50),
  provider_ref      VARCHAR(255),
  reviewer_id       UUID REFERENCES users(id),
  reviewer_notes    TEXT,
  rejected_reason   TEXT,
  submitted_at      TIMESTAMPTZ,
  reviewed_at       TIMESTAMPTZ,
  approved_at       TIMESTAMPTZ,
  expires_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_kyc_user_id ON kyc_submissions(user_id);
CREATE INDEX idx_kyc_status ON kyc_submissions(status);

CREATE TABLE user_documents (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  document_type     document_type NOT NULL,
  document_number   VARCHAR(100),
  file_url          TEXT NOT NULL,
  file_hash         VARCHAR(255),
  is_encrypted      BOOLEAN DEFAULT true,
  encryption_key_id VARCHAR(255),
  status            VARCHAR(50) DEFAULT 'pending',
  verified          BOOLEAN DEFAULT false,
  verified_at       TIMESTAMPTZ,
  expires_at        DATE,
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_documents_user_id ON user_documents(user_id);
CREATE INDEX idx_documents_type ON user_documents(document_type);

-- ============================================================
-- TRUST & SAFETY SCORES
-- ============================================================

CREATE TABLE trust_profiles (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  overall_score     DECIMAL(5,2) DEFAULT 100.00,
  safety_score      DECIMAL(5,2) DEFAULT 100.00,
  punctuality_score DECIMAL(5,2) DEFAULT 100.00,
  fraud_score       DECIMAL(5,2) DEFAULT 0.00,
  rating            DECIMAL(3,2) DEFAULT 5.00,
  total_ratings     INT DEFAULT 0,
  completed_rides   INT DEFAULT 0,
  cancelled_rides   INT DEFAULT 0,
  total_distance_km DECIMAL(10,2) DEFAULT 0,
  total_spent       DECIMAL(12,2) DEFAULT 0,
  violations        INT DEFAULT 0,
  last_incident_at  TIMESTAMPTZ,
  tier              VARCHAR(20) DEFAULT 'standard',
  is_verified       BOOLEAN DEFAULT false,
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_trust_user_id ON trust_profiles(user_id);
CREATE INDEX idx_trust_overall_score ON trust_profiles(overall_score);

CREATE TABLE trust_score_events (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type        VARCHAR(50) NOT NULL,
  score_delta       DECIMAL(5,2) NOT NULL,
  score_after       DECIMAL(5,2) NOT NULL,
  reason            TEXT,
  reference_id      UUID,
  reference_type    VARCHAR(50),
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_trust_events_user_id ON trust_score_events(user_id);
CREATE INDEX idx_trust_events_created_at ON trust_score_events(created_at);

-- ============================================================
-- DRIVER PROFILES
-- ============================================================

CREATE TABLE driver_profiles (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status            driver_status DEFAULT 'offline',
  kyc_status        kyc_status DEFAULT 'not_submitted',
  license_number    VARCHAR(50),
  license_expiry    DATE,
  license_class     VARCHAR(20),
  experience_years  SMALLINT,
  current_location  GEOMETRY(POINT, 4326),
  last_location_at  TIMESTAMPTZ,
  heading           DECIMAL(5,2),
  speed             DECIMAL(5,2),
  city_id           UUID,
  is_online         BOOLEAN DEFAULT false,
  shift_start_at    TIMESTAMPTZ,
  shift_end_at      TIMESTAMPTZ,
  acceptance_rate   DECIMAL(5,2) DEFAULT 100.00,
  cancellation_rate DECIMAL(5,2) DEFAULT 0.00,
  total_earnings    DECIMAL(12,2) DEFAULT 0,
  today_earnings    DECIMAL(10,2) DEFAULT 0,
  this_week_earnings DECIMAL(10,2) DEFAULT 0,
  active_vehicle_id UUID,
  vehicle_category  vehicle_category[],
  languages         TEXT[] DEFAULT ARRAY['en'],
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_drivers_user_id ON driver_profiles(user_id);
CREATE INDEX idx_drivers_status ON driver_profiles(status);
CREATE INDEX idx_drivers_location ON driver_profiles USING GIST(current_location);
CREATE INDEX idx_drivers_city_id ON driver_profiles(city_id);
CREATE INDEX idx_drivers_is_online ON driver_profiles(is_online);

-- ============================================================
-- VEHICLES
-- ============================================================

CREATE TABLE vehicles (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  fleet_owner_id    UUID REFERENCES users(id),
  driver_id         UUID REFERENCES driver_profiles(id),
  category          vehicle_category NOT NULL,
  status            vehicle_status DEFAULT 'inactive',
  make              VARCHAR(100) NOT NULL,
  model             VARCHAR(100) NOT NULL,
  year              SMALLINT NOT NULL,
  color             VARCHAR(50),
  plate_number      VARCHAR(30) UNIQUE NOT NULL,
  vin               VARCHAR(50) UNIQUE,
  fuel_type         fuel_type DEFAULT 'petrol',
  seating_capacity  SMALLINT DEFAULT 4,
  is_ac             BOOLEAN DEFAULT true,
  is_self_drive     BOOLEAN DEFAULT false,

  -- EV specific
  battery_capacity_kwh DECIMAL(6,2),
  range_km          DECIMAL(6,2),

  -- Registration
  registration_expiry DATE,
  insurance_expiry  DATE,
  permit_expiry     DATE,
  puc_expiry        DATE,

  -- Telemetry
  current_location  GEOMETRY(POINT, 4326),
  last_location_at  TIMESTAMPTZ,
  current_fuel_percent DECIMAL(5,2),
  current_battery_percent DECIMAL(5,2),
  odometer_km       DECIMAL(10,2) DEFAULT 0,

  -- Self-drive IoT
  iot_device_id     VARCHAR(255),
  lock_status       VARCHAR(20) DEFAULT 'locked',
  engine_status     VARCHAR(20) DEFAULT 'off',

  -- Media
  images            TEXT[] DEFAULT ARRAY[]::TEXT[],
  thumbnail_url     TEXT,

  -- Ratings
  rating            DECIMAL(3,2) DEFAULT 5.00,
  total_trips       INT DEFAULT 0,

  features          TEXT[] DEFAULT ARRAY[]::TEXT[],
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_vehicles_driver_id ON vehicles(driver_id);
CREATE INDEX idx_vehicles_fleet_owner_id ON vehicles(fleet_owner_id);
CREATE INDEX idx_vehicles_category ON vehicles(category);
CREATE INDEX idx_vehicles_status ON vehicles(status);
CREATE INDEX idx_vehicles_location ON vehicles USING GIST(current_location);
CREATE INDEX idx_vehicles_is_self_drive ON vehicles(is_self_drive);
CREATE INDEX idx_vehicles_plate_number ON vehicles(plate_number);

-- ============================================================
-- ADDRESSES & PLACES
-- ============================================================

CREATE TABLE saved_places (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label             VARCHAR(50) NOT NULL,
  name              VARCHAR(255) NOT NULL,
  address           TEXT NOT NULL,
  location          GEOMETRY(POINT, 4326) NOT NULL,
  place_id          VARCHAR(255),
  icon              VARCHAR(50) DEFAULT 'location',
  is_home           BOOLEAN DEFAULT false,
  is_work           BOOLEAN DEFAULT false,
  visit_count       INT DEFAULT 0,
  last_visited_at   TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_places_user_id ON saved_places(user_id);
CREATE INDEX idx_places_location ON saved_places USING GIST(location);

-- ============================================================
-- PRICING ENGINE
-- ============================================================

CREATE TABLE pricing_rules (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  city_id           UUID,
  vehicle_category  vehicle_category NOT NULL,
  name              VARCHAR(100) NOT NULL,
  is_active         BOOLEAN DEFAULT true,
  currency          currency DEFAULT 'INR',
  base_fare         DECIMAL(8,2) NOT NULL,
  per_km_rate       DECIMAL(6,2) NOT NULL,
  per_minute_rate   DECIMAL(6,2) NOT NULL,
  minimum_fare      DECIMAL(8,2) NOT NULL,
  booking_fee       DECIMAL(6,2) DEFAULT 0,
  cancellation_fee  DECIMAL(6,2) DEFAULT 0,
  surge_multiplier  DECIMAL(4,2) DEFAULT 1.0,
  surge_threshold   SMALLINT DEFAULT 80,
  night_surcharge_percent DECIMAL(4,2) DEFAULT 20.0,
  night_start_hour  SMALLINT DEFAULT 23,
  night_end_hour    SMALLINT DEFAULT 5,
  peak_hours        JSONB DEFAULT '[]',
  effective_from    TIMESTAMPTZ DEFAULT NOW(),
  effective_until   TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_pricing_city_category ON pricing_rules(city_id, vehicle_category);
CREATE INDEX idx_pricing_active ON pricing_rules(is_active);

-- ============================================================
-- RIDES
-- ============================================================

CREATE TABLE rides (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id       UUID NOT NULL REFERENCES users(id),
  driver_id         UUID REFERENCES driver_profiles(id),
  vehicle_id        UUID REFERENCES vehicles(id),
  pricing_rule_id   UUID REFERENCES pricing_rules(id),

  type              ride_type NOT NULL DEFAULT 'standard',
  status            ride_status NOT NULL DEFAULT 'searching',

  -- Locations
  pickup_location   GEOMETRY(POINT, 4326) NOT NULL,
  pickup_address    TEXT NOT NULL,
  pickup_place_id   VARCHAR(255),
  dropoff_location  GEOMETRY(POINT, 4326) NOT NULL,
  dropoff_address   TEXT NOT NULL,
  dropoff_place_id  VARCHAR(255),
  waypoints         JSONB DEFAULT '[]',

  -- Route
  estimated_distance_km DECIMAL(8,2),
  actual_distance_km DECIMAL(8,2),
  estimated_duration_min SMALLINT,
  actual_duration_min SMALLINT,
  route_polyline    TEXT,

  -- Fare
  estimated_fare    DECIMAL(10,2),
  base_fare         DECIMAL(10,2),
  distance_fare     DECIMAL(10,2),
  time_fare         DECIMAL(10,2),
  surge_multiplier  DECIMAL(4,2) DEFAULT 1.0,
  booking_fee       DECIMAL(6,2) DEFAULT 0,
  night_surcharge   DECIMAL(6,2) DEFAULT 0,
  promo_discount    DECIMAL(8,2) DEFAULT 0,
  promo_code        VARCHAR(50),
  final_fare        DECIMAL(10,2),

  -- Payment
  payment_method    payment_method,
  payment_status    payment_status DEFAULT 'pending',
  payment_id        UUID,

  -- Scheduling
  is_scheduled      BOOLEAN DEFAULT false,
  scheduled_at      TIMESTAMPTZ,

  -- OTP verification
  otp               VARCHAR(10),
  otp_verified      BOOLEAN DEFAULT false,

  -- Timestamps
  requested_at      TIMESTAMPTZ DEFAULT NOW(),
  driver_assigned_at TIMESTAMPTZ,
  driver_arrived_at TIMESTAMPTZ,
  trip_started_at   TIMESTAMPTZ,
  trip_completed_at TIMESTAMPTZ,
  cancelled_at      TIMESTAMPTZ,

  cancellation_reason cancellation_reason,
  cancelled_by      UUID REFERENCES users(id),

  -- Passengers
  passenger_count   SMALLINT DEFAULT 1,
  notes             TEXT,

  -- Corporate
  corporate_account_id UUID,
  cost_center       VARCHAR(100),

  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_rides_customer_id ON rides(customer_id);
CREATE INDEX idx_rides_driver_id ON rides(driver_id);
CREATE INDEX idx_rides_status ON rides(status);
CREATE INDEX idx_rides_type ON rides(type);
CREATE INDEX idx_rides_requested_at ON rides(requested_at DESC);
CREATE INDEX idx_rides_pickup_location ON rides USING GIST(pickup_location);
CREATE INDEX idx_rides_scheduled_at ON rides(scheduled_at) WHERE is_scheduled = true;

CREATE TABLE ride_location_events (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ride_id           UUID NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
  actor_id          UUID NOT NULL,
  actor_type        VARCHAR(20) NOT NULL,
  location          GEOMETRY(POINT, 4326) NOT NULL,
  heading           DECIMAL(5,2),
  speed             DECIMAL(5,2),
  accuracy          DECIMAL(6,2),
  altitude          DECIMAL(8,2),
  recorded_at       TIMESTAMPTZ NOT NULL,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_location_events_ride_id ON ride_location_events(ride_id);
CREATE INDEX idx_location_events_recorded_at ON ride_location_events(recorded_at DESC);
CREATE INDEX idx_location_events_location ON ride_location_events USING GIST(location);

CREATE TABLE ride_ratings (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ride_id           UUID UNIQUE NOT NULL REFERENCES rides(id) ON DELETE CASCADE,
  customer_id       UUID NOT NULL REFERENCES users(id),
  driver_id         UUID NOT NULL REFERENCES driver_profiles(id),
  customer_rating   DECIMAL(2,1),
  customer_review   TEXT,
  driver_rating     DECIMAL(2,1),
  driver_review     TEXT,
  customer_tags     TEXT[] DEFAULT ARRAY[]::TEXT[],
  driver_tags       TEXT[] DEFAULT ARRAY[]::TEXT[],
  rated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ratings_ride_id ON ride_ratings(ride_id);
CREATE INDEX idx_ratings_driver_id ON ride_ratings(driver_id);

-- ============================================================
-- SELF-DRIVE BOOKINGS
-- ============================================================

CREATE TABLE self_drive_bookings (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id       UUID NOT NULL REFERENCES users(id),
  vehicle_id        UUID NOT NULL REFERENCES vehicles(id),
  pricing_rule_id   UUID REFERENCES pricing_rules(id),

  status            self_drive_status DEFAULT 'searching',

  pickup_location   GEOMETRY(POINT, 4326),
  pickup_address    TEXT,
  return_location   GEOMETRY(POINT, 4326),
  return_address    TEXT,

  -- Duration
  start_time        TIMESTAMPTZ NOT NULL,
  end_time          TIMESTAMPTZ NOT NULL,
  actual_start      TIMESTAMPTZ,
  actual_end        TIMESTAMPTZ,
  extended_until    TIMESTAMPTZ,

  -- Pricing
  hourly_rate       DECIMAL(8,2),
  daily_rate        DECIMAL(8,2),
  total_hours       DECIMAL(6,2),
  base_amount       DECIMAL(10,2),
  deposit_amount    DECIMAL(10,2),
  late_fee          DECIMAL(8,2) DEFAULT 0,
  damage_fee        DECIMAL(8,2) DEFAULT 0,
  total_amount      DECIMAL(10,2),
  deposit_refunded  BOOLEAN DEFAULT false,

  -- Vehicle state
  start_odometer    DECIMAL(10,2),
  end_odometer      DECIMAL(10,2),
  start_fuel_percent DECIMAL(5,2),
  end_fuel_percent  DECIMAL(5,2),

  -- KYC verification
  kyc_verified      BOOLEAN DEFAULT false,
  license_verified  BOOLEAN DEFAULT false,

  -- Damage reports
  pre_trip_photos   TEXT[] DEFAULT ARRAY[]::TEXT[],
  post_trip_photos  TEXT[] DEFAULT ARRAY[]::TEXT[],
  damage_reported   BOOLEAN DEFAULT false,
  damage_description TEXT,

  -- Payment
  payment_method    payment_method,
  payment_status    payment_status DEFAULT 'pending',
  payment_id        UUID,

  -- Unlock
  unlock_code       VARCHAR(10),
  unlock_expiry     TIMESTAMPTZ,

  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_self_drive_customer_id ON self_drive_bookings(customer_id);
CREATE INDEX idx_self_drive_vehicle_id ON self_drive_bookings(vehicle_id);
CREATE INDEX idx_self_drive_status ON self_drive_bookings(status);
CREATE INDEX idx_self_drive_start_time ON self_drive_bookings(start_time);

-- ============================================================
-- PAYMENTS & WALLETS
-- ============================================================

CREATE TABLE wallets (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  balance           DECIMAL(12,2) DEFAULT 0.00,
  locked_balance    DECIMAL(12,2) DEFAULT 0.00,
  currency          currency DEFAULT 'INR',
  is_active         BOOLEAN DEFAULT true,
  daily_limit       DECIMAL(10,2) DEFAULT 10000.00,
  monthly_limit     DECIMAL(12,2) DEFAULT 100000.00,
  kyc_verified      BOOLEAN DEFAULT false,
  last_transaction_at TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_wallets_user_id ON wallets(user_id);

CREATE TABLE transactions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id),
  wallet_id         UUID REFERENCES wallets(id),
  type              transaction_type NOT NULL,
  status            payment_status NOT NULL DEFAULT 'pending',

  amount            DECIMAL(12,2) NOT NULL,
  currency          currency DEFAULT 'INR',

  -- Reference
  reference_id      UUID,
  reference_type    VARCHAR(50),

  -- Payment gateway
  provider          VARCHAR(50),
  provider_txn_id   VARCHAR(255),
  provider_ref      VARCHAR(255),
  provider_response JSONB,

  -- Payment method
  payment_method    payment_method,
  card_last4        VARCHAR(4),
  card_brand        VARCHAR(20),
  upi_id            VARCHAR(100),

  description       TEXT,
  failure_reason    TEXT,

  balance_before    DECIMAL(12,2),
  balance_after     DECIMAL(12,2),

  idempotency_key   VARCHAR(255) UNIQUE,
  processed_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_transactions_user_id ON transactions(user_id);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_reference ON transactions(reference_id, reference_type);
CREATE INDEX idx_transactions_created_at ON transactions(created_at DESC);
CREATE INDEX idx_transactions_idempotency ON transactions(idempotency_key);

CREATE TABLE payment_methods (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type              payment_method NOT NULL,
  is_default        BOOLEAN DEFAULT false,
  is_active         BOOLEAN DEFAULT true,

  -- Card
  card_token        TEXT,
  card_last4        VARCHAR(4),
  card_brand        VARCHAR(20),
  card_expiry       VARCHAR(7),
  card_holder       VARCHAR(255),

  -- UPI
  upi_id            VARCHAR(100),
  upi_name          VARCHAR(255),

  -- Bank
  bank_name         VARCHAR(100),
  bank_account_last4 VARCHAR(4),
  ifsc_code         VARCHAR(20),

  provider          VARCHAR(50),
  provider_token    TEXT,

  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_payment_methods_user_id ON payment_methods(user_id);

-- ============================================================
-- SUBSCRIPTIONS
-- ============================================================

CREATE TABLE subscription_plans_config (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name              subscription_plan NOT NULL,
  display_name      VARCHAR(100) NOT NULL,
  description       TEXT,
  monthly_price     DECIMAL(8,2) NOT NULL,
  quarterly_price   DECIMAL(8,2),
  annual_price      DECIMAL(8,2),
  currency          currency DEFAULT 'INR',

  -- Benefits
  monthly_rides     INT,
  ride_discount_percent DECIMAL(4,2) DEFAULT 0,
  priority_booking  BOOLEAN DEFAULT false,
  free_cancellations INT DEFAULT 0,
  dedicated_support BOOLEAN DEFAULT false,

  is_active         BOOLEAN DEFAULT true,
  features          JSONB DEFAULT '[]',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE user_subscriptions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id           UUID NOT NULL REFERENCES subscription_plans_config(id),
  status            subscription_status DEFAULT 'pending_payment',

  started_at        TIMESTAMPTZ,
  expires_at        TIMESTAMPTZ,
  next_billing_at   TIMESTAMPTZ,
  cancelled_at      TIMESTAMPTZ,

  billing_cycle     VARCHAR(20) DEFAULT 'monthly',
  amount            DECIMAL(8,2) NOT NULL,
  currency          currency DEFAULT 'INR',

  rides_used        INT DEFAULT 0,
  rides_remaining   INT,

  auto_renew        BOOLEAN DEFAULT true,
  payment_method_id UUID REFERENCES payment_methods(id),

  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_subscriptions_user_id ON user_subscriptions(user_id);
CREATE INDEX idx_subscriptions_status ON user_subscriptions(status);

-- ============================================================
-- PROMO CODES & LOYALTY
-- ============================================================

CREATE TABLE promo_codes (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code              VARCHAR(30) UNIQUE NOT NULL,
  description       TEXT,
  is_active         BOOLEAN DEFAULT true,
  discount_type     VARCHAR(20) NOT NULL,
  discount_value    DECIMAL(8,2) NOT NULL,
  max_discount      DECIMAL(8,2),
  min_ride_value    DECIMAL(8,2),
  usage_limit       INT,
  usage_per_user    INT DEFAULT 1,
  used_count        INT DEFAULT 0,
  vehicle_categories vehicle_category[],
  valid_from        TIMESTAMPTZ DEFAULT NOW(),
  valid_until       TIMESTAMPTZ,
  city_ids          UUID[] DEFAULT ARRAY[]::UUID[],
  created_by        UUID REFERENCES users(id),
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_promo_codes_code ON promo_codes(code);
CREATE INDEX idx_promo_codes_active ON promo_codes(is_active);

CREATE TABLE loyalty_points (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  total_points      INT DEFAULT 0,
  lifetime_points   INT DEFAULT 0,
  tier              VARCHAR(20) DEFAULT 'bronze',
  tier_expires_at   DATE,
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- SAFETY SYSTEM
-- ============================================================

CREATE TABLE safety_alerts (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ride_id           UUID REFERENCES rides(id),
  self_drive_id     UUID REFERENCES self_drive_bookings(id),
  user_id           UUID NOT NULL REFERENCES users(id),
  driver_id         UUID REFERENCES driver_profiles(id),

  alert_type        safety_alert_type NOT NULL,
  severity          safety_alert_severity NOT NULL DEFAULT 'warning',
  status            safety_alert_status DEFAULT 'open',

  location          GEOMETRY(POINT, 4326),
  address           TEXT,

  description       TEXT,
  ai_confidence     DECIMAL(5,4),
  raw_sensor_data   JSONB,

  -- Response
  assigned_to       UUID REFERENCES users(id),
  response_notes    TEXT,
  resolution_notes  TEXT,

  -- Emergency contacts notified
  contacts_notified TEXT[] DEFAULT ARRAY[]::TEXT[],
  authorities_notified BOOLEAN DEFAULT false,
  authority_ref     VARCHAR(100),

  triggered_at      TIMESTAMPTZ DEFAULT NOW(),
  acknowledged_at   TIMESTAMPTZ,
  resolved_at       TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_safety_alerts_ride_id ON safety_alerts(ride_id);
CREATE INDEX idx_safety_alerts_user_id ON safety_alerts(user_id);
CREATE INDEX idx_safety_alerts_status ON safety_alerts(status);
CREATE INDEX idx_safety_alerts_severity ON safety_alerts(severity);
CREATE INDEX idx_safety_alerts_triggered_at ON safety_alerts(triggered_at DESC);

CREATE TABLE trusted_contacts (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name              VARCHAR(200) NOT NULL,
  phone             VARCHAR(20) NOT NULL,
  relationship      VARCHAR(50),
  is_primary        BOOLEAN DEFAULT false,
  share_location    BOOLEAN DEFAULT true,
  notify_on_sos     BOOLEAN DEFAULT true,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_trusted_contacts_user_id ON trusted_contacts(user_id);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================

CREATE TABLE notifications (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type              notification_type NOT NULL,
  status            notification_status DEFAULT 'pending',

  title             VARCHAR(255) NOT NULL,
  body              TEXT NOT NULL,
  data              JSONB DEFAULT '{}',
  image_url         TEXT,
  action_url        TEXT,

  template_id       VARCHAR(100),
  provider          VARCHAR(50),
  provider_msg_id   VARCHAR(255),

  scheduled_at      TIMESTAMPTZ,
  sent_at           TIMESTAMPTZ,
  delivered_at      TIMESTAMPTZ,
  read_at           TIMESTAMPTZ,
  failed_at         TIMESTAMPTZ,
  failure_reason    TEXT,
  retry_count       SMALLINT DEFAULT 0,

  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- ============================================================
-- SUPPORT SYSTEM
-- ============================================================

CREATE TABLE support_tickets (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_number     VARCHAR(20) UNIQUE NOT NULL DEFAULT 'NXR-' || upper(substr(md5(random()::text), 1, 8)),
  user_id           UUID NOT NULL REFERENCES users(id),
  assigned_to       UUID REFERENCES users(id),

  category          support_category NOT NULL,
  priority          support_ticket_priority DEFAULT 'medium',
  status            support_ticket_status DEFAULT 'open',

  subject           VARCHAR(500) NOT NULL,
  description       TEXT NOT NULL,

  -- Related entities
  ride_id           UUID REFERENCES rides(id),
  self_drive_id     UUID REFERENCES self_drive_bookings(id),
  payment_id        UUID REFERENCES transactions(id),

  -- SLA
  sla_due_at        TIMESTAMPTZ,
  first_response_at TIMESTAMPTZ,
  resolved_at       TIMESTAMPTZ,
  closed_at         TIMESTAMPTZ,

  -- Resolution
  resolution_notes  TEXT,
  satisfaction_score SMALLINT,
  csat_submitted_at TIMESTAMPTZ,

  attachments       TEXT[] DEFAULT ARRAY[]::TEXT[],
  tags              TEXT[] DEFAULT ARRAY[]::TEXT[],
  metadata          JSONB DEFAULT '{}',

  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tickets_user_id ON support_tickets(user_id);
CREATE INDEX idx_tickets_status ON support_tickets(status);
CREATE INDEX idx_tickets_priority ON support_tickets(priority);
CREATE INDEX idx_tickets_assigned_to ON support_tickets(assigned_to);
CREATE INDEX idx_tickets_created_at ON support_tickets(created_at DESC);

CREATE TABLE ticket_messages (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id         UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  sender_id         UUID NOT NULL REFERENCES users(id),
  sender_role       user_role NOT NULL,
  message           TEXT NOT NULL,
  attachments       TEXT[] DEFAULT ARRAY[]::TEXT[],
  is_internal       BOOLEAN DEFAULT false,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ticket_messages_ticket_id ON ticket_messages(ticket_id);

-- ============================================================
-- FRAUD DETECTION
-- ============================================================

CREATE TABLE fraud_events (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id),
  session_id        UUID,
  ride_id           UUID REFERENCES rides(id),

  event_type        VARCHAR(100) NOT NULL,
  risk_level        fraud_risk_level NOT NULL,
  risk_score        DECIMAL(5,4) NOT NULL,

  signals           JSONB NOT NULL DEFAULT '{}',
  model_version     VARCHAR(20),

  action_taken      VARCHAR(100),
  is_confirmed      BOOLEAN,
  reviewed_by       UUID REFERENCES users(id),
  reviewed_at       TIMESTAMPTZ,
  review_notes      TEXT,

  ip_address        INET,
  device_id         VARCHAR(255),
  location          GEOMETRY(POINT, 4326),

  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_fraud_user_id ON fraud_events(user_id);
CREATE INDEX idx_fraud_risk_level ON fraud_events(risk_level);
CREATE INDEX idx_fraud_event_type ON fraud_events(event_type);
CREATE INDEX idx_fraud_created_at ON fraud_events(created_at DESC);

-- ============================================================
-- VEHICLE TELEMETRY
-- ============================================================

CREATE TABLE vehicle_telemetry (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vehicle_id        UUID NOT NULL REFERENCES vehicles(id),
  ride_id           UUID REFERENCES rides(id),

  location          GEOMETRY(POINT, 4326) NOT NULL,
  heading           DECIMAL(5,2),
  speed_kmh         DECIMAL(5,2),
  altitude_m        DECIMAL(8,2),
  accuracy_m        DECIMAL(6,2),

  fuel_percent      DECIMAL(5,2),
  battery_percent   DECIMAL(5,2),
  engine_temp_c     DECIMAL(5,2),
  rpm               INT,

  odometer_km       DECIMAL(10,2),

  engine_on         BOOLEAN,
  door_locked       BOOLEAN,
  ac_on             BOOLEAN,

  gps_signal        SMALLINT,
  network_type      VARCHAR(10),

  diagnostics       JSONB DEFAULT '{}',
  alerts            JSONB DEFAULT '[]',

  recorded_at       TIMESTAMPTZ NOT NULL,
  created_at        TIMESTAMPTZ DEFAULT NOW()
) PARTITION BY RANGE (recorded_at);

CREATE TABLE vehicle_telemetry_2026 PARTITION OF vehicle_telemetry
  FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');

CREATE INDEX idx_telemetry_vehicle_id ON vehicle_telemetry(vehicle_id);
CREATE INDEX idx_telemetry_ride_id ON vehicle_telemetry(ride_id);
CREATE INDEX idx_telemetry_location ON vehicle_telemetry USING GIST(location);
CREATE INDEX idx_telemetry_recorded_at ON vehicle_telemetry(recorded_at DESC);

-- ============================================================
-- ADMIN & RBAC
-- ============================================================

CREATE TABLE permissions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name              VARCHAR(100) UNIQUE NOT NULL,
  description       TEXT,
  resource          VARCHAR(50) NOT NULL,
  action            VARCHAR(50) NOT NULL,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE roles (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name              VARCHAR(50) UNIQUE NOT NULL,
  display_name      VARCHAR(100) NOT NULL,
  description       TEXT,
  is_system         BOOLEAN DEFAULT false,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE role_permissions (
  role_id           UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id     UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_roles (
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id           UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  assigned_by       UUID REFERENCES users(id),
  assigned_at       TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, role_id)
);

-- ============================================================
-- AUDIT LOGS
-- ============================================================

CREATE TABLE audit_logs (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID REFERENCES users(id),
  actor_id          UUID REFERENCES users(id),
  actor_role        VARCHAR(50),

  action            VARCHAR(100) NOT NULL,
  resource          VARCHAR(50) NOT NULL,
  resource_id       VARCHAR(255),

  changes           JSONB,
  old_values        JSONB,
  new_values        JSONB,

  ip_address        INET,
  user_agent        TEXT,
  request_id        VARCHAR(255),

  result            VARCHAR(20) DEFAULT 'success',
  error_message     TEXT,

  created_at        TIMESTAMPTZ DEFAULT NOW()
) PARTITION BY RANGE (created_at);

CREATE TABLE audit_logs_2026 PARTITION OF audit_logs
  FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');

CREATE INDEX idx_audit_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_actor_id ON audit_logs(actor_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_audit_resource ON audit_logs(resource, resource_id);
CREATE INDEX idx_audit_created_at ON audit_logs(created_at DESC);

-- ============================================================
-- CITIES & GEOFENCES
-- ============================================================

CREATE TABLE cities (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name              VARCHAR(100) NOT NULL,
  state             VARCHAR(100),
  country           VARCHAR(100) NOT NULL,
  country_code      CHAR(2) NOT NULL,
  timezone          VARCHAR(50) NOT NULL,
  currency          currency DEFAULT 'INR',
  is_active         BOOLEAN DEFAULT true,
  boundary          GEOMETRY(MULTIPOLYGON, 4326),
  center            GEOMETRY(POINT, 4326),
  metadata          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_cities_boundary ON cities USING GIST(boundary);
CREATE INDEX idx_cities_country ON cities(country_code);

CREATE TABLE geofences (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  city_id           UUID REFERENCES cities(id),
  name              VARCHAR(100) NOT NULL,
  type              VARCHAR(50) NOT NULL,
  boundary          GEOMETRY(POLYGON, 4326) NOT NULL,
  rules             JSONB DEFAULT '{}',
  is_active         BOOLEAN DEFAULT true,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_geofences_boundary ON geofences USING GIST(boundary);
CREATE INDEX idx_geofences_city_id ON geofences(city_id);

-- ============================================================
-- COMMUTE AI (Predictive)
-- ============================================================

CREATE TABLE commute_patterns (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  pattern_type      VARCHAR(50) NOT NULL,
  day_of_week       SMALLINT[],
  usual_hour        SMALLINT,

  origin_location   GEOMETRY(POINT, 4326),
  origin_address    TEXT,
  destination_location GEOMETRY(POINT, 4326),
  destination_address TEXT,

  vehicle_preference vehicle_category,
  avg_fare          DECIMAL(8,2),
  occurrence_count  INT DEFAULT 1,

  last_occurrence   TIMESTAMPTZ,
  confidence_score  DECIMAL(5,4),

  is_active         BOOLEAN DEFAULT true,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_commute_user_id ON commute_patterns(user_id);
CREATE INDEX idx_commute_origin ON commute_patterns USING GIST(origin_location);

-- ============================================================
-- DRIVER EARNINGS
-- ============================================================

CREATE TABLE driver_earnings (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id         UUID NOT NULL REFERENCES driver_profiles(id) ON DELETE CASCADE,
  ride_id           UUID REFERENCES rides(id),

  type              VARCHAR(50) NOT NULL,
  amount            DECIMAL(10,2) NOT NULL,
  platform_commission DECIMAL(10,2),
  net_amount        DECIMAL(10,2),

  description       TEXT,
  date              DATE NOT NULL,

  status            VARCHAR(20) DEFAULT 'pending',
  settled_at        TIMESTAMPTZ,
  settlement_id     UUID,

  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_driver_earnings_driver_id ON driver_earnings(driver_id);
CREATE INDEX idx_driver_earnings_date ON driver_earnings(date DESC);

CREATE TABLE driver_payouts (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id         UUID NOT NULL REFERENCES driver_profiles(id),

  amount            DECIMAL(10,2) NOT NULL,
  currency          currency DEFAULT 'INR',

  bank_account_id   UUID,
  upi_id            VARCHAR(100),

  provider          VARCHAR(50),
  provider_ref      VARCHAR(255),
  status            VARCHAR(20) DEFAULT 'pending',

  period_start      DATE NOT NULL,
  period_end        DATE NOT NULL,

  processed_at      TIMESTAMPTZ,
  failed_reason     TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_payouts_driver_id ON driver_payouts(driver_id);

-- ============================================================
-- FEATURE FLAGS
-- ============================================================

CREATE TABLE feature_flags (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key               VARCHAR(100) UNIQUE NOT NULL,
  description       TEXT,
  is_enabled        BOOLEAN DEFAULT false,
  rollout_percent   SMALLINT DEFAULT 0,
  targeting_rules   JSONB DEFAULT '[]',
  city_ids          UUID[] DEFAULT ARRAY[]::UUID[],
  user_ids          UUID[] DEFAULT ARRAY[]::UUID[],
  updated_by        UUID REFERENCES users(id),
  updated_at        TIMESTAMPTZ DEFAULT NOW(),
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_feature_flags_key ON feature_flags(key);

-- ============================================================
-- UPDATE TIMESTAMPS TRIGGERS
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users', 'driver_profiles', 'vehicles', 'rides', 'wallets',
    'transactions', 'trust_profiles', 'kyc_submissions', 'support_tickets',
    'self_drive_bookings', 'user_subscriptions', 'pricing_rules',
    'commute_patterns', 'user_documents'
  ] LOOP
    EXECUTE format('CREATE TRIGGER trg_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION update_updated_at()', t);
  END LOOP;
END;
$$;

-- ============================================================
-- SEED: Permissions & Roles
-- ============================================================

INSERT INTO permissions (name, resource, action, description) VALUES
  ('rides.read', 'rides', 'read', 'View rides'),
  ('rides.write', 'rides', 'write', 'Manage rides'),
  ('users.read', 'users', 'read', 'View users'),
  ('users.write', 'users', 'write', 'Manage users'),
  ('users.ban', 'users', 'ban', 'Ban users'),
  ('drivers.read', 'drivers', 'read', 'View drivers'),
  ('drivers.write', 'drivers', 'write', 'Manage drivers'),
  ('payments.read', 'payments', 'read', 'View payments'),
  ('payments.refund', 'payments', 'refund', 'Issue refunds'),
  ('kyc.review', 'kyc', 'review', 'Review KYC submissions'),
  ('safety.manage', 'safety', 'manage', 'Manage safety alerts'),
  ('analytics.read', 'analytics', 'read', 'View analytics'),
  ('config.write', 'config', 'write', 'Modify system config'),
  ('admin.manage', 'admin', 'manage', 'Manage admin users'),
  ('audit.read', 'audit', 'read', 'View audit logs');

INSERT INTO roles (name, display_name, description, is_system) VALUES
  ('super_admin', 'Super Administrator', 'Full system access', true),
  ('admin', 'Administrator', 'Platform administration', true),
  ('operations', 'Operations Manager', 'Day-to-day operations', true),
  ('support_agent', 'Support Agent', 'Customer support', true),
  ('finance', 'Finance Manager', 'Payment and financial operations', true),
  ('kyc_reviewer', 'KYC Reviewer', 'Document and identity review', true);

COMMIT;
