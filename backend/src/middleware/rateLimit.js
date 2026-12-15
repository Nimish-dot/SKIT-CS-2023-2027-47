/**
 * Simple in-memory rate limiter (fixed window).
 *
 *   createRateLimiter({ windowMs: 15 * 60 * 1000, max: 10, keyFn: (req) => req.ip })
 *
 * Requests over the limit get HTTP 429 with a Retry-After header.
 * State is kept in memory, so it resets when the server restarts and is
 * not shared between several server copies (fine for this project).
 */
const MAX_TRACKED_KEYS = 10000;

const createRateLimiter = ({
  windowMs,
  max,
  keyFn,
  message = 'Too many attempts. Please try again later.',
  now = Date.now,
}) => {
  const hits = new Map();

  const removeExpired = (currentTime) => {
    for (const [key, entry] of hits) {
      if (entry.resetAt <= currentTime) {
        hits.delete(key);
      }
    }
  };

  return (req, res, next) => {
    const currentTime = now();
    const key = keyFn ? keyFn(req) : req.ip || 'unknown';

    if (hits.size > MAX_TRACKED_KEYS) {
      removeExpired(currentTime);
    }

    let entry = hits.get(key);

    if (!entry || entry.resetAt <= currentTime) {
      entry = { count: 0, resetAt: currentTime + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;

    if (entry.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - currentTime) / 1000));

      res.setHeader('Retry-After', String(retryAfterSeconds));

      return res.status(429).json({
        success: false,
        message,
      });
    }

    return next();
  };
};

module.exports = { createRateLimiter };