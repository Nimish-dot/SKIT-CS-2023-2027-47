const SUPPORTED_SPORTS = [
  'Athletics',
  'Badminton',
  'Basketball',
  'Cricket',
  'Football',
];

/**
 * Returns the supported sport name with correct capital letters
 * (for example "cricket" becomes "Cricket"), or null if it is not supported.
 */
const normalizeSport = (sport) => {
  if (typeof sport !== 'string') {
    return null;
  }

  const wanted = sport.trim().toLowerCase();

  return SUPPORTED_SPORTS.find((name) => name.toLowerCase() === wanted) || null;
};

/**
 * Validates the body of POST /api/assessments.
 * Returns { valid, errors, sport } where sport is the normalized name.
 */
const validateAssessmentCreation = (data) => {
  const errors = [];
  const body = data && typeof data === 'object' ? data : {};

  const sport = normalizeSport(body.sport);

  if (typeof body.sport !== 'string' || body.sport.trim().length === 0) {
    errors.push('Sport is required');
  } else if (sport === null) {
    errors.push('Sport must be one of: ' + SUPPORTED_SPORTS.join(', '));
  }

  if (
    body.videoUrl !== undefined &&
    body.videoUrl !== null &&
    typeof body.videoUrl !== 'string'
  ) {
    errors.push('Video URL must be text');
  }

  return { valid: errors.length === 0, errors, sport };
};

module.exports = {
  SUPPORTED_SPORTS,
  normalizeSport,
  validateAssessmentCreation,
};