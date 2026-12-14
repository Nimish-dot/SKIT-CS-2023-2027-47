const mongoose = require("mongoose");

const PERFORMANCE_LEVELS = [
  "",
  "Needs Improvement",
  "Average",
  "Good",
  "Excellent"
];

const assessmentSchema = new mongoose.Schema(
  {
    athleteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Athlete",
      required: true
    },

    sport: {
      type: String,
      required: true
    },

    videoUrl: {
      type: String,
      default: ""
    },

    // Uploaded video details (filled in by the video upload sprint)
    videoFileName: {
      type: String,
      default: ""
    },

    videoSizeBytes: {
      type: Number,
      default: 0,
      min: 0
    },

    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending"
    },

    performanceScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },

    performanceLevel: {
      type: String,
      enum: PERFORMANCE_LEVELS,
      default: ""
    },

    feedback: {
      type: String,
      default: ""
    },

    completedAt: {
      type: Date
    },

    failureReason: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

// "My assessments, newest first" (athlete history screen)
assessmentSchema.index({ athleteId: 1, createdAt: -1 });

module.exports = mongoose.model("Assessment", assessmentSchema);