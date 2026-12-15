const express = require("express");

const {
  createPerformance,
  getPerformances,
} = require("../controllers/performanceController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// Every performance route needs a logged-in athlete
router.use(requireAuth);

router.post("/", createPerformance);
router.get("/", getPerformances);

module.exports = router;