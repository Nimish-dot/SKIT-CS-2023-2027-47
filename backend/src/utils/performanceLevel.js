/**
 * Classifies an overall score from 0 to 100.
 * Uses the same boundaries as the AI module (ai_ml/scoring/performance_level.py).
 */
const getPerformanceLevel = (score) => {
  if (typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 100) {
    throw new Error('Score must be a number between 0 and 100');
  }

  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 50) return 'Average';
  return 'Needs Improvement';
};

module.exports = { getPerformanceLevel };