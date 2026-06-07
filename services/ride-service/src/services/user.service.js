const { query } = require('../lib/db');

async function getProfile(userId) {
  const result = await query(
    'SELECT id, email, name, role, created_at, updated_at FROM users WHERE id = $1',
    [userId],
  );
  return result.rows[0] || null;
}

async function updateProfile(userId, { name }) {
  const result = await query(
    'UPDATE users SET name = $1, updated_at = NOW() WHERE id = $2 RETURNING id, email, name, role, created_at, updated_at',
    [name, userId],
  );
  return result.rows[0];
}

async function listUsers() {
  const result = await query('SELECT id, email, name, role, created_at, updated_at FROM users ORDER BY created_at DESC');
  return result.rows;
}

module.exports = {
  getProfile,
  updateProfile,
  listUsers,
};
