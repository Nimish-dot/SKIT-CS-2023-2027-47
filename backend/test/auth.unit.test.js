const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'unit-test-secret-at-least-16-chars';

const { hashPassword, verifyPassword } = require('../src/utils/password');
const { signToken, verifyToken } = require('../src/utils/token');
const { requireAuth, requireSelf } = require('../src/middleware/auth');

// ---------- password ----------
test('hashPassword never stores the plain password and salts each hash', async () => {
  const a = await hashPassword('secret123');
  const b = await hashPassword('secret123');

  assert.ok(a.startsWith('scrypt:'));
  assert.ok(!a.includes('secret123'));
  assert.notEqual(a, b);
});

test('verifyPassword accepts the right password and rejects the wrong one', async () => {
  const hash = await hashPassword('secret123');

  assert.equal(await verifyPassword('secret123', hash), true);
  assert.equal(await verifyPassword('wrong-pass', hash), false);
});

test('verifyPassword returns false for missing or malformed hashes', async () => {
  assert.equal(await verifyPassword('x', undefined), false);
  assert.equal(await verifyPassword('x', 'plain-text'), false);
  assert.equal(await verifyPassword('x', 'scrypt:zz:zz'), false);
  assert.equal(await verifyPassword(undefined, 'scrypt:aa:bb'), false);
});

test('hashPassword rejects an empty password', async () => {
  await assert.rejects(() => hashPassword(''));
});

// ---------- token ----------
test('signToken / verifyToken round trip', () => {
  const token = signToken({ sub: 'athlete1' });
  const payload = verifyToken(token);

  assert.equal(payload.sub, 'athlete1');
  assert.ok(payload.exp > payload.iat);
});

test('verifyToken rejects a tampered payload', () => {
  const token = signToken({ sub: 'athlete1' });
  const [h, , s] = token.split('.');
  const forged = Buffer.from(
    JSON.stringify({ sub: 'someone-else', exp: 9999999999 })
  ).toString('base64url');

  assert.throws(() => verifyToken(h + '.' + forged + '.' + s), { statusCode: 401 });
});

test('verifyToken rejects an expired token', () => {
  const token = signToken({ sub: 'athlete1' }, -10);

  assert.throws(() => verifyToken(token), { statusCode: 401 });
});

test('verifyToken rejects alg:none and garbage tokens', () => {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({ sub: 'a', exp: 9999999999 })
  ).toString('base64url');

  assert.throws(() => verifyToken(header + '.' + body + '.'), { statusCode: 401 });
  assert.throws(() => verifyToken('not-a-token'), { statusCode: 401 });
  assert.throws(() => verifyToken(undefined), { statusCode: 401 });
});

test('verifyToken rejects a token signed with another secret', () => {
  const token = signToken({ sub: 'athlete1' });

  process.env.JWT_SECRET = 'a-completely-different-secret-value';
  assert.throws(() => verifyToken(token), { statusCode: 401 });
  process.env.JWT_SECRET = 'unit-test-secret-at-least-16-chars';
});

// ---------- middleware ----------
const fakeRes = () => {
  const res = { statusCode: null, body: null };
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

test('requireAuth returns 401 when the header is missing', () => {
  const res = fakeRes();
  let called = false;

  requireAuth({ headers: {} }, res, () => {
    called = true;
  });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.success, false);
  assert.equal(called, false);
});

test('requireAuth returns 401 for an invalid token', () => {
  const res = fakeRes();

  requireAuth({ headers: { authorization: 'Bearer abc.def.ghi' } }, res, () => {});

  assert.equal(res.statusCode, 401);
});

test('requireAuth sets req.auth for a valid token', () => {
  const req = { headers: { authorization: 'Bearer ' + signToken({ sub: 'athlete1' }) } };
  const res = fakeRes();
  let called = false;

  requireAuth(req, res, () => {
    called = true;
  });

  assert.equal(called, true);
  assert.equal(req.auth.athleteId, 'athlete1');
});

test('requireSelf allows own id and blocks other ids', () => {
  const ok = fakeRes();
  let called = false;

  requireSelf({ auth: { athleteId: 'a1' }, params: { id: 'a1' } }, ok, () => {
    called = true;
  });
  assert.equal(called, true);

  const blocked = fakeRes();
  requireSelf({ auth: { athleteId: 'a1' }, params: { id: 'a2' } }, blocked, () => {});
  assert.equal(blocked.statusCode, 403);
});