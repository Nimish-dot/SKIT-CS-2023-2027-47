const express = require('express');

const { getLeaderboard } = require('../controllers/leaderboardController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Needs a logged-in athlete
router.get('/', requireAuth, getLeaderboard);

module.exports = router;