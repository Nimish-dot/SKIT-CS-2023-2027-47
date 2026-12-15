const test = require('node:test');
const assert = require('node:assert/strict');

const { createRateLimiter } = require('../src/middleware/rateLimit');
const { getPerformanceLevel } = require('../src/utils/performanceLevel');

// ---------- performance level ----------
test('getPerformanceLevel uses the same boundaries as the AI module', () => {
  const cases = [
    [0, 'Needs Improvement'],
    [49.99, 'Needs Improvement'],
    [50, 'Average'],
    [69.99, 'Average'],
    [70, 'Good'],
    [84.99, 'Good'],
    [85, 'Excellent'],
    [100, 'Excellent'],
  ];

  cases.forEach(([score, level]) => {
    assert.equal(getPerformanceLevel(score), level);
  });
});

test('getPerformanceLevel rejects invalid scores', () => {
  [-1, 101, NaN, Infinity, '80', null, undefined].forEach((score) => {
    assert.throws(() => getPerformanceLevel(score));
  });
});

// ---------- rate limiter ----------
const fakeRes = () => {
  const res = { statusCode: null, body: null, headers: {} };
  res.setHeader = (name, value) => {
    res.headers[name] = value;
  };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    res.body = data;
    return res;
  };
  return res;
};

const hit = (limiter, req) => {
  const res = fakeRes();
  let passed = false;

  limiter(req, res, () => {
    passed = true;
  });

  return { passed, res };
};

test('rate limiter allows requests up to the limit and then returns 429', () => {
  const limiter = createRateLimiter({ windowMs: 60000, max: 3, now: () => 1000 });
  const req = { ip: '1.1.1.1' };

  assert.equal(hit(limiter, req).passed, true);
  assert.equal(hit(limiter, req).passed, true);
  assert.equal(hit(limiter, req).passed, true);

  const blocked = hit(limiter, req);

  assert.equal(blocked.passed, false);
  assert.equal(blocked.res.statusCode, 429);
  assert.equal(blocked.res.body.success, false);
  assert.equal(blocked.res.headers['Retry-After'], '60');
});

test('rate limiter tracks each key separately', () => {
  const limiter = createRateLimiter({
    windowMs: 60000,
    max: 1,
    keyFn: (req) => req.key,
    now: () => 1000,
  });

  assert.equal(hit(limiter, { key: 'a' }).passed, true);
  assert.equal(hit(limiter, { key: 'a' }).passed, false);
  assert.equal(hit(limiter, { key: 'b' }).passed, true);
});

test('rate limiter lets requests through again after the window', () => {
  let time = 1000;
  const limiter = createRateLimiter({ windowMs: 60000, max: 1, now: () => time });
  const req = { ip: '2.2.2.2' };

  assert.equal(hit(limiter, req).passed, true);
  assert.equal(hit(limiter, req).passed, false);

  time += 60001;

  assert.equal(hit(limiter, req).passed, true);
});

test('rate limiter reports the remaining wait in Retry-After', () => {
  let time = 0;
  const limiter = createRateLimiter({ windowMs: 60000, max: 1, now: () => time });
  const req = { ip: '3.3.3.3' };

  hit(limiter, req);
  time = 45000;

  assert.equal(hit(limiter, req).res.headers['Retry-After'], '15');
});