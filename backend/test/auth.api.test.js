const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'api-test-secret-at-least-16-chars';

const app = require('../src/app');
const { signToken } = require('../src/utils/token');

let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = 'http://127.0.0.1:' + server.address().port;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

const post = (path, body) =>
  fetch(baseUrl + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

test('POST /api/athletes/register requires a password', async () => {
  const response = await post('/api/athletes/register', {
    name: 'Test Athlete',
    email: 'test@example.com',
    sport: 'Cricket',
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.success, false);
});

test('POST /api/athletes/register rejects a short password', async () => {
  const response = await post('/api/athletes/register', {
    name: 'Test Athlete',
    email: 'test@example.com',
    password: '123',
    sport: 'Cricket',
  });

  assert.equal(response.status, 400);
});

test('POST /api/athletes/login rejects missing fields', async () => {
  const response = await post('/api/athletes/login', { email: 'a@b.com' });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.success, false);
});

test('GET /api/athletes/:id without a token returns 401', async () => {
  const response = await fetch(baseUrl + '/api/athletes/507f1f77bcf86cd799439011');
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.success, false);
});

test('GET /api/athletes/:id for a different athlete returns 403', async () => {
  const token = signToken({ sub: '507f1f77bcf86cd799439011' });

  const response = await fetch(baseUrl + '/api/athletes/507f1f77bcf86cd799439012', {
    headers: { Authorization: 'Bearer ' + token },
  });

  assert.equal(response.status, 403);
});

test('GET /api/athletes/:id with a malformed id returns 400', async () => {
  const token = signToken({ sub: 'invalid-id' });

  const response = await fetch(baseUrl + '/api/athletes/invalid-id', {
    headers: { Authorization: 'Bearer ' + token },
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.equal(body.message, 'Invalid athlete ID');
});

test('GET /api/athletes (list) requires a token', async () => {
  const response = await fetch(baseUrl + '/api/athletes');

  assert.equal(response.status, 401);
});