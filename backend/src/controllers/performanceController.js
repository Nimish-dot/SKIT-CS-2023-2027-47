const mongoose = require("mongoose");
const Performance = require("../models/performanceModel");
const Assessment = require("../models/assessmentModel");
const Athlete = require("../models/athleteModel");
const { getPerformanceLevel } = require("../utils/performanceLevel");

const METRIC_NAMES = ["speed", "agility", "accuracy", "consistency"];

// POST /api/performance
// Saves the four metrics for one of the logged-in athlete's assessments,
// marks the assessment as completed and updates the athlete's summary.
const createPerformance = async (req, res) => {
  try {
    const body = req.body || {};
    const { assessmentId, aiFeedback } = body;

    if (
      !assessmentId ||
      METRIC_NAMES.some((name) => body[name] === undefined)
    ) {
      return res.status(400).json({
        success: false,
        message: "Assessment ID and all four performance metrics are required",
      });
    }

    if (!mongoose.isValidObjectId(assessmentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assessment ID",
      });
    }

    const metrics = METRIC_NAMES.map((name) => body[name]);

    if (
      metrics.some(
        (value) =>
          typeof value !== "number" ||
          !Number.isFinite(value) ||
          value < 0 ||
          value > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Performance metrics must be numbers between 0 and 100",
      });
    }

    const assessment = await Assessment.findById(assessmentId);

    // Someone else's assessment looks the same as a missing one
    if (!assessment || String(assessment.athleteId) !== req.auth.athleteId) {
      return res.status(404).json({
        success: false,
        message: "Assessment not found",
      });
    }

    if (await Performance.exists({ assessmentId })) {
      return res.status(409).json({
        success: false,
        message: "Performance has already been saved for this assessment",
      });
    }

    const overallScore = Number(
      (metrics.reduce((sum, value) => sum + value, 0) / metrics.length).toFixed(2)
    );
    const performanceLevel = getPerformanceLevel(overallScore);

    const performance = await Performance.create({
      assessmentId,
      speed: body.speed,
      agility: body.agility,
      accuracy: body.accuracy,
      consistency: body.consistency,
      overallScore,
      performanceLevel,
      aiFeedback: aiFeedback || "",
    });

    assessment.status = "completed";
    assessment.performanceScore = overallScore;
    assessment.performanceLevel = performanceLevel;
    assessment.feedback = aiFeedback || "";
    assessment.completedAt = new Date();
    await assessment.save();

    await Athlete.applyAssessmentResult(assessment.athleteId, overallScore);

    return res.status(201).json({
      success: true,
      message: "Performance saved successfully",
      performance,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Performance has already been saved for this assessment",
      });
    }

    console.error("Create performance error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to save performance",
    });
  }
};

// GET /api/performance  -> performance records of the logged-in athlete only
const getPerformances = async (req, res) => {
  try {
    const assessments = await Assessment.find({
      athleteId: req.auth.athleteId,
    }).select("_id");

    const performances = await Performance.find({
      assessmentId: { $in: assessments.map((assessment) => assessment._id) },
    })
      .populate("assessmentId", "sport status createdAt completedAt")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: performances.length,
      performances,
    });
  } catch (error) {
    console.error("Get performances error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch performances",
    });
  }
};

module.exports = { createPerformance, getPerformances };