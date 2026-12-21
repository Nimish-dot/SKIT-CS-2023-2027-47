const { normalizeSport, SUPPORTED_SPORTS } = require('./assessmentValidator');

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

/**
 * Validates the query string of GET /api/leaderboard
 * (for example ?sport=Cricket&limit=10).
 *
 * Returns { valid, errors, sport, limit }:
 *   sport  the normalized sport name, or null for all sports
 *   limit  a whole number from 1 to 50 (default 20)
 */
const validateLeaderboardQuery = (query) => {
  const errors = [];
  const params = query && typeof query === 'object' ? query : {};

  let sport = null;
  let limit = DEFAULT_LIMIT;

  const rawSport = params.sport;

  if (rawSport !== undefined && rawSport !== '' && String(rawSport).toLowerCase() !== 'all') {
    sport = normalizeSport(rawSport);

    if (sport === null) {
      errors.push('Sport must be one of: ' + SUPPORTED_SPORTS.join(', '));
    }
  }

  const rawLimit = params.limit;

  if (rawLimit !== undefined && rawLimit !== '') {
    const text = String(rawLimit).trim();
    const number = Number(text);

    if (!/^[0-9]+$/.test(text) || number < 1 || number > MAX_LIMIT) {
      errors.push('Limit must be a whole number between 1 and ' + MAX_LIMIT);
    } else {
      limit = number;
    }
  }

  return { valid: errors.length === 0, errors, sport, limit };
};

module.exports = {
  DEFAULT_LIMIT,
  MAX_LIMIT,
  validateLeaderboardQuery,
};