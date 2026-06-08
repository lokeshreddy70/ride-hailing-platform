import fs from 'fs';
import path from 'path';
import jwt from 'jsonwebtoken';

const PRIV_KEY = process.env.JWT_PRIVATE_KEY || (() => {
  try {
    return fs.readFileSync(path.join(__dirname, 'keys', 'private.pem'), 'utf8');
  } catch (e) {
    return undefined as any;
  }
})();

const PUB_KEY = process.env.JWT_PUBLIC_KEY || (() => {
  try {
    return fs.readFileSync(path.join(__dirname, 'keys', 'public.pem'), 'utf8');
  } catch (e) {
    return undefined as any;
  }
})();

export function signAccessToken(payload: object) {
  if (!PRIV_KEY) throw new Error('No JWT private key available');
  return jwt.sign(payload, PRIV_KEY, { algorithm: 'RS256', expiresIn: '15m' });
}

export function signRefreshToken(payload: object) {
  if (!PRIV_KEY) throw new Error('No JWT private key available');
  return jwt.sign(payload, PRIV_KEY, { algorithm: 'RS256', expiresIn: '30d' });
}

export function verifyToken(token: string) {
  if (!PUB_KEY) throw new Error('No JWT public key available');
  return jwt.verify(token, PUB_KEY, { algorithms: ['RS256'] });
}
