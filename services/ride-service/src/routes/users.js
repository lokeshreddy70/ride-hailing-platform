const express = require('express');
const { body, validationResult } = require('express-validator');
const { requireAuth } = require('../middleware/auth');
const { getProfile, updateProfile, listUsers } = require('../services/user.service');

const router = express.Router();

router.get('/me', requireAuth, async (req, res) => {
  const profile = await getProfile(req.user.id);
  return res.json({ user: profile });
});

router.patch(
  '/me',
  requireAuth,
  [body('name').isLength({ min: 2 }).withMessage('Name must have at least 2 characters.')],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }
    const user = await updateProfile(req.user.id, req.body);
    return res.json({ user });
  },
);

router.get('/', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden.' });
  }
  const users = await listUsers();
  return res.json({ users });
});

module.exports = router;
