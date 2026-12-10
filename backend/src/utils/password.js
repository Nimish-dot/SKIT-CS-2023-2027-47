const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);

const KEY_LENGTH = 64;
const SALT_BYTES = 16;

/** Stored format: scrypt:<saltHex>:<hashHex> (built-in crypto, no extra package). */
const hashPassword = async (password) => {
  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('Password must be a non-empty string');
  }

  const salt = crypto.randomBytes(SALT_BYTES);
  const derived = await scrypt(password, salt, KEY_LENGTH);

return 'scrypt:' + salt.toString('hex') + ':' + derived.toString('hex');};

/** Returns false (never throws) for wrong passwords or malformed hashes. */
const verifyPassword = async (password, stored) => {
  if (typeof password !== 'string' || typeof stored !== 'string') {
    return false;
  }

  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }

  try {
    const salt = Buffer.from(parts[1], 'hex');
    const expected = Buffer.from(parts[2], 'hex');

    if (salt.length === 0 || expected.length === 0) {
      return false;
    }

    const actual = await scrypt(password, salt, expected.length);

    return crypto.timingSafeEqual(actual, expected);
  } catch (error) {
    return false;
  }
};

module.exports = { hashPassword, verifyPassword };