const crypto = require('crypto');

const DEFAULT_EXPIRY_SECONDS = 7 * 24 * 60 * 60; // 7 days

const getSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret || secret.length < 16) {
    const error = new Error('JWT_SECRET is missing or too short (min 16 characters)');
    error.statusCode = 500;
    throw error;
  }

  return secret;
};

const base64url = (input) => Buffer.from(input).toString('base64url');

const sign = (data, secret) =>
  crypto.createHmac('sha256', secret).update(data).digest('base64url');

/** Creates an HS256 JSON Web Token. payload example: { sub: athleteId } */
const signToken = (payload, expiresInSeconds = DEFAULT_EXPIRY_SECONDS) => {
  const secret = getSecret();
  const now = Math.floor(Date.now() / 1000);

  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64url(
    JSON.stringify({ ...payload, iat: now, exp: now + expiresInSeconds })
  );

 const signature = sign(header + '.' + body, secret);

 return header + '.' + body + '.' + signature;
};

const unauthorized = (message) => {
  const error = new Error(message);
  error.statusCode = 401;
  return error;
};

/** Returns the payload, or throws an error with statusCode 401. */
const verifyToken = (token) => {
  const secret = getSecret();

  if (typeof token !== 'string') {
    throw unauthorized('Invalid token');
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    throw unauthorized('Invalid token');
  }

  const [header, body, signature] = parts;

  let parsedHeader;
  let payload;

  try {
    parsedHeader = JSON.parse(Buffer.from(header, 'base64url').toString());
    payload = JSON.parse(Buffer.from(body, 'base64url').toString());
  } catch (error) {
    throw unauthorized('Invalid token');
  }

  // Only accept HS256 (rejects the "alg: none" trick)
  if (!parsedHeader || parsedHeader.alg !== 'HS256') {
    throw unauthorized('Invalid token');
  }

  const expected = Buffer.from(sign(header + '.' + body, secret));
  const received = Buffer.from(signature);

  if (
    expected.length !== received.length ||
    !crypto.timingSafeEqual(expected, received)
  ) {
    throw unauthorized('Invalid token');
  }

  if (typeof payload.exp !== 'number' || payload.exp <= Math.floor(Date.now() / 1000)) {
    throw unauthorized('Session expired');
  }

  return payload;
};

module.exports = { signToken, verifyToken };