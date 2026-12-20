const mongoose = require("mongoose");

const athleteSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },

    // Salted password hash (never the plain password).
    // select:false keeps it out of normal queries; request it explicitly
    // with .select("+passwordHash") (only the login route does).
    passwordHash: { type: String, select: false },

    sport: { type: String, required: true, trim: true },

    location: { type: String, default: "" },

    age: { type: Number, min: 5, max: 100 },

    // Summary values shown in the athlete profile.
    // performanceScore is the average overall score of completed assessments.
    performanceScore: { type: Number, default: 0, min: 0, max: 100 },
    assessmentsCompleted: { type: Number, default: 0, min: 0 },

    lastLoginAt: { type: Date }
  },
  {
    timestamps: true,
    toJSON: {
      // The hash is never sent to the app, even if selected.
      transform: (doc, ret) => {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      }
    }
  }
);

// Fast lookups for leaderboard / filtering by sport
athleteSchema.index({ sport: 1, performanceScore: -1 });

// Leaderboard across all sports (best average first)
athleteSchema.index({ performanceScore: -1, assessmentsCompleted: -1 });

/**
 * Adds one completed assessment to the athlete's summary.
 * Runs as a single atomic update, so two assessments finishing at the same
 * time cannot overwrite each other:
 *   newAverage = (oldAverage * oldCount + score) / (oldCount + 1)
 */
athleteSchema.statics.applyAssessmentResult = function (athleteId, score) {
  const count = { $ifNull: ["$assessmentsCompleted", 0] };
  const average = { $ifNull: ["$performanceScore", 0] };

  return this.updateOne({ _id: athleteId }, [
    {
      $set: {
        performanceScore: {
          $round: [
            {
              $divide: [
                { $add: [{ $multiply: [average, count] }, score] },
                { $add: [count, 1] }
              ]
            },
            2
          ]
        },
        assessmentsCompleted: { $add: [count, 1] }
      }
    }
  ], { updatePipeline: true }); // Mongoose 9 needs this option for pipeline updates
};

/**
 * Leaderboard query: athletes who completed at least one assessment,
 * best average score first. Ties are broken by more completed assessments,
 * then by who registered first, so the order is always the same.
 *   sport: optional sport name (exact match), limit: number of athletes
 * No email addresses are selected.
 */
athleteSchema.statics.getLeaderboard = function ({ sport = null, limit = 20 } = {}) {
  const filter = { assessmentsCompleted: { $gt: 0 } };

  if (sport) {
    filter.sport = sport;
  }

  return this.find(filter)
    .select("name sport location performanceScore assessmentsCompleted")
    .sort({ performanceScore: -1, assessmentsCompleted: -1, createdAt: 1 })
    .limit(limit);
};

module.exports = mongoose.model("Athlete", athleteSchema);4