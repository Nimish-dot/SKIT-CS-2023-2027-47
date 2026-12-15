const express = require('express');

const {
  registerAthlete,
  loginAthlete,
  getAthleteById,
  getAthletes,
  updateAthlete,
  changePassword,
} = require('../controllers/athleteController');
const { requireAuth, requireSelf } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');

const router = express.Router();

const MINUTES_15 = 15 * 60 * 1000;

// 10 login attempts per 15 minutes for the same address + email
const loginLimiter = createRateLimiter({
  windowMs: MINUTES_15,
  max: 10,
  keyFn: (req) =>
    (req.ip || '') + '|' + String((req.body && req.body.email) || '').toLowerCase(),
  message: 'Too many login attempts. Please try again in a few minutes.',
});

// 20 registrations per hour from the same address
const registerLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 20,
  keyFn: (req) => req.ip || 'unknown',
  message: 'Too many registrations. Please try again later.',
});

// 10 password changes per 15 minutes for the same athlete
const passwordLimiter = createRateLimiter({
  windowMs: MINUTES_15,
  max: 10,
  keyFn: (req) => (req.auth && req.auth.athleteId) || req.ip || 'unknown',
  message: 'Too many password change attempts. Please try again later.',
});

// Public
router.post('/register', registerLimiter, registerAthlete);
router.post('/login', loginLimiter, loginAthlete);

// Protected (Authorization: Bearer <token>)
router.get('/', requireAuth, getAthletes);
router.get('/:id', requireAuth, requireSelf, getAthleteById);
router.patch('/:id', requireAuth, requireSelf, updateAthlete);
router.post('/:id/password', requireAuth, requireSelf, passwordLimiter, changePassword);

module.exports = router;