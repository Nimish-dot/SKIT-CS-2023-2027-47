const { summarizeScores, planSummaryFixes } = require('../utils/athleteSummary');

describe('summarizeScores', () => {
  test('an empty list gives zeros', () => {
    expect(summarizeScores([])).toEqual({ assessmentsCompleted: 0, performanceScore: 0 });
  });

  test('averages the scores', () => {
    expect(summarizeScores([80, 60])).toEqual({
      assessmentsCompleted: 2,
      performanceScore: 70,
    });
  });

  test('rounds the average to 2 decimals', () => {
    expect(summarizeScores([70, 70, 71]).performanceScore).toBe(70.33);
  });

  test('a single score is its own average', () => {
    expect(summarizeScores([82.5])).toEqual({
      assessmentsCompleted: 1,
      performanceScore: 82.5,
    });
  });

  test.each([[[-1]], [[101]], [[NaN]], [['80']], [[null]]])('rejects invalid scores %p', (scores) => {
    expect(() => summarizeScores(scores)).toThrow();
  });

  test('rejects a non-array', () => {
    expect(() => summarizeScores('80')).toThrow();
  });
});

describe('planSummaryFixes', () => {
  const athletes = [
    { _id: 'a1', assessmentsCompleted: 2, performanceScore: 70 },
    { _id: 'a2', assessmentsCompleted: 5, performanceScore: 99 },
    { _id: 'a3', assessmentsCompleted: 3, performanceScore: 50 },
    { _id: 'a4' },
  ];

  const scores = {
    a1: [80, 60],
    a2: [90],
  };

  test('only athletes with wrong values are listed', () => {
    const fixes = planSummaryFixes(athletes, scores);

    expect(fixes.map((fix) => fix.athleteId)).toEqual(['a2', 'a3']);
  });

  test('shows the old and the corrected values', () => {
    const fixes = planSummaryFixes(athletes, scores);

    expect(fixes[0]).toEqual({
      athleteId: 'a2',
      before: { assessmentsCompleted: 5, performanceScore: 99 },
      after: { assessmentsCompleted: 1, performanceScore: 90 },
    });
  });

  test('athletes without completed assessments are reset to zero', () => {
    const fixes = planSummaryFixes(athletes, scores);

    expect(fixes[1].after).toEqual({ assessmentsCompleted: 0, performanceScore: 0 });
  });

  test('older documents without summary fields count as zero', () => {
    expect(planSummaryFixes([{ _id: 'a4' }], {})).toEqual([]);
  });

  test('nothing to fix when everything matches', () => {
    expect(planSummaryFixes([athletes[0]], scores)).toEqual([]);
  });
});