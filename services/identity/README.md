Identity Service (stub)

Run locally:

```bash
cd services/identity
npm install
node dist/server.js     # or `node src/server.ts` with ts-node
```

Endpoints:
- `GET /health`
- `POST /auth/send-otp` { phone }
- `POST /auth/verify-otp` { otpId, code }

This is a stub for local development. Replace with NestJS implementation for production.
