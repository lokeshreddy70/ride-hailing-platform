const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../lib/db');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../lib/jwt');

async function getUserByEmail(email) {
  const result = await query('SELECT id, email, name, role, password_hash FROM users WHERE email = $1', [email.toLowerCase()]);
  return result.rows[0] || null;
}

async function getUserById(id) {
  const result = await query('SELECT id, email, name, role FROM users WHERE id = $1', [id]);
  return result.rows[0] || null;
}

async function createUser({ email, name, password, role = 'customer' }) {
  const passwordHash = await bcrypt.hash(password, 12);
  const id = uuidv4();
  await query(
    'INSERT INTO users (id, email, name, role, password_hash, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, NOW(), NOW())',
    [id, email.toLowerCase(), name, role, passwordHash],
  );
  return getUserById(id);
}

function createSafeUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };
}

async function verifyPassword(user, password) {
  return bcrypt.compare(password, user.password_hash);
}

async function createTokens(user) {
  const payload = createSafeUser(user);
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken({ id: user.id, tokenId: uuidv4() });
  await query(
    'INSERT INTO refresh_tokens (id, user_id, token, user_agent, created_at, expires_at) VALUES ($1, $2, $3, $4, NOW(), NOW() + INTERVAL ''7 days'')',
    [uuidv4(), user.id, refreshToken, '',],
  );
  return { accessToken, refreshToken, user: payload };
}

async function rotateRefreshToken(token) {
  const payload = verifyRefreshToken(token);
  const tokenRow = await query('SELECT id, user_id FROM refresh_tokens WHERE token = $1', [token]);
  if (!tokenRow.rows[0]) {
    throw new Error('Invalid refresh token.');
  }

  const newRefreshToken = signRefreshToken({ id: payload.id, tokenId: uuidv4() });
  await query('DELETE FROM refresh_tokens WHERE token = $1', [token]);
  await query(
    'INSERT INTO refresh_tokens (id, user_id, token, user_agent, created_at, expires_at) VALUES ($1, $2, $3, $4, NOW(), NOW() + INTERVAL ''7 days'')',
    [uuidv4(), payload.id, newRefreshToken, ''],
  );

  const user = await getUserById(payload.id);
  return { accessToken: signAccessToken(createSafeUser(user)), refreshToken: newRefreshToken, user: createSafeUser(user) };
}

async function revokeRefreshToken(token) {
  await query('DELETE FROM refresh_tokens WHERE token = $1', [token]);
}

module.exports = {
  getUserByEmail,
  getUserById,
  createUser,
  createSafeUser,
  verifyPassword,
  createTokens,
  rotateRefreshToken,
  revokeRefreshToken,
};
