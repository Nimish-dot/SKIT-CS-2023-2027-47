const {
  DEFAULT_LIMIT,
  MAX_LIMIT,
  validateLeaderboardQuery,
} = require('../validators/leaderboardValidator');

describe('validateLeaderboardQuery', () => {
  test('no query gives all sports and the default limit', () => {
    const result = validateLeaderboardQuery({});

    expect(result.valid).toBe(true);
    expect(result.sport).toBeNull();
    expect(result.limit).toBe(DEFAULT_LIMIT);
  });

  test('a missing query object is allowed', () => {
    expect(validateLeaderboardQuery(undefined).valid).toBe(true);
    expect(validateLeaderboardQuery(null).limit).toBe(DEFAULT_LIMIT);
  });

  test('sport is normalized', () => {
    expect(validateLeaderboardQuery({ sport: 'cricket' }).sport).toBe('Cricket');
    expect(validateLeaderboardQuery({ sport: ' FOOTBALL ' }).sport).toBe('Football');
  });

  test.each(['all', 'ALL', ''])('sport %p means all sports', (sport) => {
    const result = validateLeaderboardQuery({ sport });

    expect(result.valid).toBe(true);
    expect(result.sport).toBeNull();
  });

  test('rejects an unsupported sport', () => {
    expect(validateLeaderboardQuery({ sport: 'Chess' }).valid).toBe(false);
  });

  test('limit is read from text', () => {
    expect(validateLeaderboardQuery({ limit: '10' }).limit).toBe(10);
    expect(validateLeaderboardQuery({ limit: String(MAX_LIMIT) }).limit).toBe(MAX_LIMIT);
  });

  test.each(['0', '-1', '51', '1.5', 'abc', '10x', ' ', '1e1'])('rejects limit %p', (limit) => {
    expect(validateLeaderboardQuery({ limit }).valid).toBe(false);
  });

  test('reports every problem', () => {
    const result = validateLeaderboardQuery({ sport: 'Chess', limit: '0' });

    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(2);
  });
});