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

    // Summary values shown in the athlete profile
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

module.exports = mongoose.model("Athlete", athleteSchema);