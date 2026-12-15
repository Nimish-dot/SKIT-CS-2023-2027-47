const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'week12-test-secret-at-least-16-chars';

const app = require('../src/app');
const { signToken } = require('../src/utils/token');

const ME = '507f1f77bcf86cd799439011';
const OTHER = '507f1f77bcf86cd799439012';

let server;
let baseUrl;
let headers;

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = 'http://127.0.0.1:' + server.address().port;

  headers = {
    'Content-Type': 'application/json',
    Authorization: 'Bearer ' + signToken({ sub: ME }),
  };
});

test.after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

const call = (method, path, body, customHeaders) =>
  fetch(baseUrl + path, {
    method,
    headers: customHeaders || headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

// ---------- routes that now need a login ----------
test('assessment and performance routes require a token', async () => {
  const noToken = { 'Content-Type': 'application/json' };

  const requests = [
    ['GET', '/api/assessments'],
    ['POST', '/api/assessments'],
    ['GET', '/api/assessments/' + ME],
    ['GET', '/api/performance'],
    ['POST', '/api/performance'],
  ];

  for (const [method, path] of requests) {
    const response = await call(method, path, method === 'POST' ? {} : undefined, noToken);

    assert.equal(response.status, 401, method + ' ' + path);
  }
});

test('an invalid token is rejected', async () => {
  const response = await call('GET', '/api/assessments', undefined, {
    Authorization: 'Bearer not.a.token',
  });

  assert.equal(response.status, 401);
});

// ---------- assessments ----------
test('POST /api/assessments rejects an unsupported sport', async () => {
  const response = await call('POST', '/api/assessments', { sport: 'Chess' });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.match(body.message, /Sport must be one of/);
});

test('POST /api/assessments blocks creating one for another athlete', async () => {
  const response = await call('POST', '/api/assessments', {
    athleteId: OTHER,
    sport: 'Cricket',
  });

  assert.equal(response.status, 403);
});

test('GET /api/assessments/:id rejects a malformed id', async () => {
  const response = await call('GET', '/api/assessments/invalid-id');
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.message, 'Invalid assessment ID');
});

// ---------- performance ----------
test('POST /api/performance rejects out-of-range metrics', async () => {
  const response = await call('POST', '/api/performance', {
    assessmentId: OTHER,
    speed: 120,
    agility: 80,
    accuracy: 80,
    consistency: 80,
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.message, 'Performance metrics must be numbers between 0 and 100');
});

// ---------- profile update ----------
test('PATCH /api/athletes/:id requires a token', async () => {
  const response = await call('PATCH', '/api/athletes/' + ME, { name: 'New Name' }, {
    'Content-Type': 'application/json',
  });

  assert.equal(response.status, 401);
});

test('PATCH /api/athletes/:id blocks editing another athlete', async () => {
  const response = await call('PATCH', '/api/athletes/' + OTHER, { name: 'New Name' });

  assert.equal(response.status, 403);
});

test('PATCH /api/athletes/:id rejects an invalid age', async () => {
  const response = await call('PATCH', '/api/athletes/' + ME, { age: 3 });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.success, false);
});

test('PATCH /api/athletes/:id rejects fields that cannot be changed', async () => {
  const response = await call('PATCH', '/api/athletes/' + ME, { email: 'new@example.com' });

  assert.equal(response.status, 400);
});

test('PATCH /api/athletes/:id rejects an empty update', async () => {
  const response = await call('PATCH', '/api/athletes/' + ME, {});

  assert.equal(response.status, 400);
});

// ---------- change password ----------
test('POST /api/athletes/:id/password requires a token', async () => {
  const response = await call(
    'POST',
    '/api/athletes/' + ME + '/password',
    { currentPassword: 'oldpass1', newPassword: 'newpass1' },
    { 'Content-Type': 'application/json' }
  );

  assert.equal(response.status, 401);
});

test('POST /api/athletes/:id/password blocks another athlete', async () => {
  const response = await call('POST', '/api/athletes/' + OTHER + '/password', {
    currentPassword: 'oldpass1',
    newPassword: 'newpass1',
  });

  assert.equal(response.status, 403);
});

test('POST /api/athletes/:id/password rejects a short new password', async () => {
  const response = await call('POST', '/api/athletes/' + ME + '/password', {
    currentPassword: 'oldpass1',
    newPassword: '123',
  });

  assert.equal(response.status, 400);
});

test('POST /api/athletes/:id/password rejects an unchanged password', async () => {
  const response = await call('POST', '/api/athletes/' + ME + '/password', {
    currentPassword: 'samepass1',
    newPassword: 'samepass1',
  });

  assert.equal(response.status, 400);
});