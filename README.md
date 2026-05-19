# NEXORA Mobility Platform

## Local Deployment

This workspace includes a local deployment scaffold for the full NEXORA platform.

### Available panels

- Admin Dashboard: http://localhost:3100
- Customer Rider Portal: http://localhost:3200
- Driver Portal: http://localhost:3300

### Local endpoints

- Ride service: http://localhost:3003/api/health
- Kafka UI: http://localhost:8080
- PostgreSQL: localhost:5432
- Redis: localhost:6379
- Kafka broker: localhost:29092

### Start the local stack

```bash
cd infrastructure/docker
docker compose -f docker-compose.local.yml up -d
```

If Docker is not installed, run the helper script from PowerShell:

```powershell
cd infrastructure/docker
./check-docker.ps1
```

> Note: Docker is required to run the local compose stack. Docker is not available in this terminal environment, so containers were not started here.

### Notes

- `ride-service` is wired to PostgreSQL, Redis, and Kafka in the local stack.
- A lightweight ride-service stub is included in `services/ride-service` so the Docker Compose stack can build and run locally even if backend source is not present.
- The admin dashboard is a Next.js app built in `web/admin`.
- Customer and driver panels are static preview apps in `web/customer` and `web/driver`.

### Useful commands

```bash
# build admin dashboard locally
cd web/admin
npm install
npm run build

# build ride service if backend source is present
cd services/ride-service
npm install
npm run build
```

## Vercel deployment

- Admin Dashboard: https://nexora-admin-dashboard-seven.vercel.app
- Customer Rider Portal: https://nexora-customer-portal.vercel.app
- Driver Portal: https://nexora-driver-portal.vercel.app
