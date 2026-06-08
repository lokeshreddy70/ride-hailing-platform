Write-Host "Starting local services with Docker Compose..."
docker compose up --build
# After services are up, run web demo:
# NEXT_PUBLIC_IDENTITY_URL=http://localhost:3001 npm run dev (in apps/pushpaka-web)
