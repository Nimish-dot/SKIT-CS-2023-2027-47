const { verifyToken } = require('../utils/token');

/**
 * Requires "Authorization: Bearer <token>".
 * On success sets req.auth = { athleteId }.
 */
const requireAuth = (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }

  try {
    const payload = verifyToken(token);
    req.auth = { athleteId: String(payload.sub) };
    return next();
  } catch (error) {
    if (error.statusCode === 401) {
      return res.status(401).json({
        success: false,
        message: error.message,
      });
    }
    return next(error);
  }
};

/**
 * Athletes may only read their own account (route param :id).
 * Must be used after requireAuth.
 */
const requireSelf = (req, res, next) => {
  if (!req.auth || req.auth.athleteId !== req.params.id) {
    return res.status(403).json({
      success: false,
      message: 'You can only access your own account',
    });
  }
  return next();
};

module.exports = { requireAuth, requireSelf };