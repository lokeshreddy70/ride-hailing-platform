This folder is intended to hold RSA key pair files for JWT signing.

- `private.pem` - RSA private key (PEM) used to sign RS256 JWTs. In production, store this in a secrets manager (AWS KMS/Secrets Manager) and do NOT commit it to git.
- `public.pem` - RSA public key (PEM) distributed to services to verify JWTs.

For development you can generate a test key pair with:

```bash
openssl genrsa -out private.pem 2048
openssl rsa -in private.pem -pubout -out public.pem
```

Place the files here locally during development or configure `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` env vars.
