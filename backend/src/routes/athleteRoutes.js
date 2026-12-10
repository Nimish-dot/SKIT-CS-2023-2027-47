const express = require('express');

const {
  registerAthlete,
  loginAthlete,
  getAthleteById,
  getAthletes,
} = require('../controllers/athleteController');
const { requireAuth, requireSelf } = require('../middleware/auth');

const router = express.Router();

// Public
router.post('/register', registerAthlete);
router.post('/login', loginAthlete);

// Protected (Authorization: Bearer <token>)
router.get('/', requireAuth, getAthletes);
router.get('/:id', requireAuth, requireSelf, getAthleteById);

module.exports = router;
