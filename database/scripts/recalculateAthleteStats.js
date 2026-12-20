/**
 * Repair tool: recalculates every athlete's assessmentsCompleted and
 * performanceScore from their completed assessments.
 *
 * Use it if the summary values ever look wrong (for example after deleting
 * assessments by hand in Atlas).
 *
 *   Preview only (changes nothing):
 *     MONGO_URI="mongodb+srv://..." node scripts/recalculateAthleteStats.js --dry-run
 *   Apply the fixes:
 *     MONGO_URI="mongodb+srv://..." node scripts/recalculateAthleteStats.js
 *
 * PowerShell:
 *     $env:MONGO_URI = "mongodb+srv://..."
 *     node scripts/recalculateAthleteStats.js --dry-run
 *
 * Run it from the database folder. Never put the connection string in a file
 * that is committed.
 */
const mongoose = require('mongoose');

const Athlete = require('../models/athleteModel');
const Assessment = require('../models/assessmentModel');
const { planSummaryFixes } = require('../utils/athleteSummary');

const loadScoresByAthlete = async () => {
  const groups = await Assessment.aggregate([
    { $match: { status: 'completed' } },
    { $group: { _id: '$athleteId', scores: { $push: '$performanceScore' } } },
  ]);

  const scoresByAthlete = {};

  groups.forEach((group) => {
    scoresByAthlete[String(group._id)] = group.scores;
  });

  return scoresByAthlete;
};

const run = async () => {
  const dryRun = process.argv.includes('--dry-run');
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.error('Set MONGO_URI first (see the comment at the top of this file).');
    process.exitCode = 1;
    return;
  }

  await mongoose.connect(uri);

  try {
    const athletes = await Athlete.find().select('assessmentsCompleted performanceScore');
    const fixes = planSummaryFixes(athletes, await loadScoresByAthlete());

    console.log('Athletes checked: ' + athletes.length);
    console.log('Athletes to fix:  ' + fixes.length);

    fixes.forEach((fix) => {
      console.log(
        fix.athleteId +
          ': ' +
          JSON.stringify(fix.before) +
          ' -> ' +
          JSON.stringify(fix.after)
      );
    });

    if (dryRun) {
      console.log('Dry run: nothing was changed.');
      return;
    }

    for (const fix of fixes) {
      await Athlete.updateOne({ _id: fix.athleteId }, { $set: fix.after });
    }

    console.log('Done.');
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) {
  run().catch((error) => {
    console.error('Failed: ' + error.message);
    process.exitCode = 1;
  });
}