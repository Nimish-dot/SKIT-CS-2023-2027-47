const Athlete = require('../models/athleteModel');

/**
 * Tiny evaluator for the few MongoDB expressions used by
 * Athlete.applyAssessmentResult(), so the update maths can be tested
 * without a database.
 */
const evaluate = (expression, doc) => {
  if (typeof expression === 'string' && expression.startsWith('$')) {
    return doc[expression.slice(1)];
  }

  if (typeof expression === 'number') {
    return expression;
  }

  const operator = Object.keys(expression)[0];
  const args = expression[operator];

  if (operator === '$ifNull') {
    const value = evaluate(args[0], doc);
    return value === undefined || value === null ? evaluate(args[1], doc) : value;
  }

  const values = args.map((arg) => evaluate(arg, doc));

  if (operator === '$add') return values.reduce((a, b) => a + b, 0);
  if (operator === '$multiply') return values.reduce((a, b) => a * b, 1);
  if (operator === '$divide') return values[0] / values[1];
  if (operator === '$round') return Math.round(values[0] * 10 ** values[1]) / 10 ** values[1];

  throw new Error('Unsupported operator ' + operator);
};

const applyPipeline = (doc, pipeline) => {
  const result = { ...doc };

  pipeline.forEach((stage) => {
    const assignments = {};

    Object.keys(stage.$set).forEach((field) => {
      // Every expression reads the document as it was before this stage
      assignments[field] = evaluate(stage.$set[field], doc);
    });

    Object.assign(result, assignments);
  });

  return result;
};

const pipelineFor = (score) => Athlete.applyAssessmentResult('507f1f77bcf86cd799439011', score).getUpdate();

describe('Athlete.applyAssessmentResult', () => {
  test('first assessment sets the average to its score', () => {
    const result = applyPipeline(
      { performanceScore: 0, assessmentsCompleted: 0 },
      pipelineFor(82.5)
    );

    expect(result.performanceScore).toBe(82.5);
    expect(result.assessmentsCompleted).toBe(1);
  });

  test('keeps a running average', () => {
    const result = applyPipeline(
      { performanceScore: 80, assessmentsCompleted: 2 },
      pipelineFor(65)
    );

    // (80 * 2 + 65) / 3 = 75
    expect(result.performanceScore).toBe(75);
    expect(result.assessmentsCompleted).toBe(3);
  });

  test('rounds the average to 2 decimals', () => {
    const result = applyPipeline(
      { performanceScore: 70, assessmentsCompleted: 2 },
      pipelineFor(71)
    );

    // (70 * 2 + 71) / 3 = 70.3333...
    expect(result.performanceScore).toBe(70.33);
  });

  test('works for older documents without the summary fields', () => {
    const result = applyPipeline({}, pipelineFor(90));

    expect(result.performanceScore).toBe(90);
    expect(result.assessmentsCompleted).toBe(1);
  });
});

describe('athlete model', () => {
  test('summary fields default to zero', () => {
    const athlete = new Athlete({ name: 'A B', email: 'a@b.com', sport: 'Cricket' });

    expect(athlete.performanceScore).toBe(0);
    expect(athlete.assessmentsCompleted).toBe(0);
  });

  test('passwordHash is never included in JSON', () => {
    const athlete = new Athlete({
      name: 'A B',
      email: 'a@b.com',
      sport: 'Cricket',
      passwordHash: 'scrypt:aa:bb',
    });

    expect(athlete.toJSON().passwordHash).toBeUndefined();
  });
});