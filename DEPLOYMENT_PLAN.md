# Nexora Mobility Platform Deployment and Architecture

## Live Production URLs

- Backend API: `https://nexora-ride-service.vercel.app`
- Admin Dashboard: `https://nexora-admin-dashboard-seven.vercel.app`
- Customer / Rider Portal: `https://nexora-customer-portal.vercel.app`
- Driver Portal: `https://nexora-driver-portal.vercel.app`

## Current System Architecture

### Backend

- `services/ride-service`
  - Express-based API service
  - Key routes:
    - `POST /api/auth/login`
    - `GET /api/auth/me`
    - `GET /api/health`
    - `GET /api/rides`
    - `POST /api/book`
    - `GET /api/drivers`
    - `GET /api/bookings`
  - Production deployment configured through Vercel
  - CORS enabled for deployed frontend origins

### Admin Frontend

- `web/admin`
  - Next.js 15 application
  - Live production build deployed to Vercel
  - Uses backend API at `https://nexora-ride-service.vercel.app/api`
  - Routes available:
    - `/login`
    - `/dashboard`
    - `/rides`
    - `/drivers`
    - `/settings`

### Rider Frontend

- `web/customer`
  - Static HTML/CSS portal
  - Integrated with backend login and booking endpoints
  - Demo rider credentials used for live booking flow

### Driver Frontend

- `web/driver`
  - Static HTML/CSS portal
  - Integrated with backend login and live driver dashboard endpoints
  - Demo driver credentials used for live status and ride data

## Production-Grade Goals Achieved

- Live backend server deployed on Vercel
- Frontend applications deployed as separate live projects
- Customer and driver portals connected to the backend API
- Admin dashboard connected to the backend API
- Health and routing endpoints validated live

## Immediate Next Phase

### Product architecture and platform expansion

- Build complete mobile apps for Rider and Driver using React Native or Flutter
- Add full enterprise Admin / Super Admin / Ops / Fraud / Safety dashboards
- Implement true session management, refresh token rotation, and secure device trust
- Add production-grade PostgreSQL schema, Redis caching, and backup policies
- Add event-driven dispatch and routing services for multi-modal mobility
- Add payments / wallet / loyalty / subscription / invoice / tax systems
- Add AI-native features such as predictive booking, arrival confidence, surge shield, and trust graph
- Add offline continuity and low-network support for customer and driver experiences
- Add compliance, audit logs, and security posture hardening

### Engineering delivery plan

1. Finalize platform domain model and database schema
2. Convert the current Express backend into microservices or service modules
3. Build shared API contracts and OpenAPI documentation
4. Build customer and driver mobile app shells with complete onboarding flows
5. Build admin and operations dashboards with RBAC and data-driven control planes
6. Add performance, load, and security testing
7. Harden deployment pipelines, monitoring, and alerting

## Notes

This repository now contains a live prototype-grade deployment with active backend and frontend connectivity. The next phase is scaling this into a full-category system by implementing the complete service and product architecture described above.
