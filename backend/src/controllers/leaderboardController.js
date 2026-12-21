const Athlete = require("../models/athleteModel");
const { validateLeaderboardQuery } = require("../validators/leaderboardValidator");

// GET /api/leaderboard?sport=Cricket&limit=20
// Ranks athletes by their average score. Needs a logged-in athlete.
// Only public values are returned (no email addresses).
const getLeaderboard = async (req, res) => {
  try {
    const validation = validateLeaderboardQuery(req.query);

    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    const athletes = await Athlete.getLeaderboard({
      sport: validation.sport,
      limit: validation.limit,
    });

    const leaderboard = athletes.map((athlete, index) => ({
      rank: index + 1,
      id: String(athlete._id),
      name: athlete.name,
      sport: athlete.sport,
      location: athlete.location || "",
      performanceScore: athlete.performanceScore,
      assessmentsCompleted: athlete.assessmentsCompleted,
      isMe: String(athlete._id) === req.auth.athleteId,
    }));

    return res.status(200).json({
      success: true,
      sport: validation.sport || "All",
      count: leaderboard.length,
      leaderboard,
    });
  } catch (error) {
    console.error("Get leaderboard error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch the leaderboard",
    });
  }
};

module.exports = { getLeaderboard };