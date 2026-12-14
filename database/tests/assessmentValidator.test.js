const {
  SUPPORTED_SPORTS,
  normalizeSport,
  validateAssessmentCreation,
} = require('../validators/assessmentValidator');

describe('normalizeSport', () => {
  test('fixes capital letters and spaces', () => {
    expect(normalizeSport('cricket')).toBe('Cricket');
    expect(normalizeSport('  FOOTBALL ')).toBe('Football');
  });

  test.each(['Chess', '', '   ', null, undefined, 5])('returns null for %p', (value) => {
    expect(normalizeSport(value)).toBeNull();
  });

  test('every supported sport maps to itself', () => {
    SUPPORTED_SPORTS.forEach((sport) => {
      expect(normalizeSport(sport)).toBe(sport);
    });
  });
});

describe('validateAssessmentCreation', () => {
  test('accepts a supported sport and returns it normalized', () => {
    const result = validateAssessmentCreation({ sport: 'basketball' });

    expect(result.valid).toBe(true);
    expect(result.sport).toBe('Basketball');
  });

  test('accepts an optional video URL', () => {
    expect(
      validateAssessmentCreation({ sport: 'Cricket', videoUrl: 'https://example.com/v.mp4' }).valid
    ).toBe(true);
  });

  test('rejects a missing sport', () => {
    expect(validateAssessmentCreation({}).valid).toBe(false);
  });

  test('rejects an unsupported sport', () => {
    expect(validateAssessmentCreation({ sport: 'Chess' }).valid).toBe(false);
  });

  test('rejects a non-text video URL', () => {
    expect(validateAssessmentCreation({ sport: 'Cricket', videoUrl: 42 }).valid).toBe(false);
  });

  test.each([undefined, null, 'text', 5])('handles a bad body %p', (body) => {
    expect(validateAssessmentCreation(body).valid).toBe(false);
  });
});