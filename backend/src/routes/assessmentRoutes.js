const express = require('express');

const {
  createAssessment,
  getAssessments,
  getAssessmentById,
} = require('../controllers/assessmentController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Every assessment route needs a logged-in athlete
router.use(requireAuth);

router.post('/', createAssessment);
router.get('/', getAssessments);
router.get('/:id', getAssessmentById);

module.exports = router;