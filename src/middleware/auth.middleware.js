const { verifyToken } = require('../utils/jwt');
const User = require('../models/User');
const { AppError } = require('./error.middleware');

/**
 * Protects a route: requires a valid `Authorization: Bearer <token>` header.
 * On success, attaches `req.user` (the authenticated user document, minus
 * the password hash) to the request.
 */
async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new AppError('Authentication token missing or malformed', 401, 'UNAUTHORIZED');
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (_err) {
      throw new AppError('Invalid or expired token', 401, 'INVALID_TOKEN');
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      throw new AppError('User for this token no longer exists', 401, 'UNAUTHORIZED');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireAuth };
