const mongoose = require("mongoose");
const Assessment = require("../models/assessmentModel");
const Athlete = require("../models/athleteModel");
const { validateAssessmentCreation } = require("../validators/assessmentValidator");

// POST /api/assessments
// The assessment always belongs to the logged-in athlete (from the token).
const createAssessment = async (req, res) => {
  try {
    const body = req.body || {};
    const athleteId = req.auth.athleteId;

    if (body.athleteId !== undefined) {
      if (!mongoose.isValidObjectId(body.athleteId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid athlete ID",
        });
      }

      if (String(body.athleteId) !== athleteId) {
        return res.status(403).json({
          success: false,
          message: "You can only create assessments for your own account",
        });
      }
    }

    const validation = validateAssessmentCreation(body);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const athlete = await Athlete.findById(athleteId);

    if (!athlete) {
      return res.status(404).json({
        success: false,
        message: "Athlete not found",
      });
    }

    const assessment = await Assessment.create({
      athleteId,
      sport: validation.sport,
      videoUrl: body.videoUrl || "",
      status: "pending",
    });

    return res.status(201).json({
      success: true,
      message: "Assessment created successfully",
      assessment,
    });
  } catch (error) {
    console.error("Create assessment error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to create assessment",
    });
  }
};

// GET /api/assessments  -> only the logged-in athlete's assessments
const getAssessments = async (req, res) => {
  try {
    const assessments = await Assessment.find({ athleteId: req.auth.athleteId })
      .sort({ createdAt: -1 })
      .limit(100);

    return res.status(200).json({
      success: true,
      count: assessments.length,
      assessments,
    });
  } catch (error) {
    console.error("Get assessments error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch assessments",
    });
  }
};

// GET /api/assessments/:id  -> only if it belongs to the logged-in athlete
const getAssessmentById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assessment ID",
      });
    }

    const assessment = await Assessment.findById(id);

    // Someone else's assessment looks the same as a missing one
    if (!assessment || String(assessment.athleteId) !== req.auth.athleteId) {
      return res.status(404).json({
        success: false,
        message: "Assessment not found",
      });
    }

    return res.status(200).json({
      success: true,
      assessment,
    });
  } catch (error) {
    console.error("Get assessment error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch assessment",
    });
  }
};

module.exports = {
  createAssessment,
  getAssessments,
  getAssessmentById,
};