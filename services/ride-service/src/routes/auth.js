const express = require('express');
const { body, validationResult } = require('express-validator');
const { getUserByEmail, verifyPassword, createTokens, rotateRefreshToken, revokeRefreshToken } = require('../services/auth.service');
const { verifyRefreshToken } = require('../lib/jwt');

const router = express.Router();

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Email must be valid.'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters long.'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const { email, password } = req.body;
    const user = await getUserByEmail(email);
    if (!user || !(await verifyPassword(user, password))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const tokens = await createTokens(user);
    return res.json(tokens);
  },
);

router.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token is required.' });
  }

  try {
    verifyRefreshToken(refreshToken);
    const tokenPair = await rotateRefreshToken(refreshToken);
    return res.json(tokenPair);
  } catch (error) {
    return res.status(401).json({ error: error.message || 'Invalid refresh token.' });
  }
});

router.post('/logout', async (req, res) => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    await revokeRefreshToken(refreshToken);
  }
  return res.status(204).send();
});

module.exports = router;
