const Athlete = require('../models/athleteModel');

describe('Athlete.getLeaderboard', () => {
  test('only athletes with a completed assessment are ranked', () => {
    const query = Athlete.getLeaderboard();

    expect(query.getFilter()).toEqual({ assessmentsCompleted: { $gt: 0 } });
  });

  test('a sport adds a sport filter', () => {
    const query = Athlete.getLeaderboard({ sport: 'Cricket' });

    expect(query.getFilter()).toEqual({
      assessmentsCompleted: { $gt: 0 },
      sport: 'Cricket',
    });
  });

  test('uses the default limit of 20 and a custom one', () => {
    expect(Athlete.getLeaderboard().getOptions().limit).toBe(20);
    expect(Athlete.getLeaderboard({ limit: 5 }).getOptions().limit).toBe(5);
  });

  test('sorts best average first with fixed tie-breakers', () => {
    const sort = Athlete.getLeaderboard().getOptions().sort;
    const entries = sort instanceof Map ? Array.from(sort.entries()) : Object.entries(sort);

    expect(entries).toEqual([
      ['performanceScore', -1],
      ['assessmentsCompleted', -1],
      ['createdAt', 1],
    ]);
  });

  test('never selects the email or the password hash', () => {
    const projection = Athlete.getLeaderboard().projection();

    expect(projection).toEqual({
      name: 1,
      sport: 1,
      location: 1,
      performanceScore: 1,
      assessmentsCompleted: 1,
    });
  });
});

describe('athlete indexes', () => {
  test('has an index for the all-sports leaderboard', () => {
    const indexes = Athlete.schema.indexes().map(([fields]) => fields);

    expect(indexes).toContainEqual({ performanceScore: -1, assessmentsCompleted: -1 });
    expect(indexes).toContainEqual({ sport: 1, performanceScore: -1 });
  });
});