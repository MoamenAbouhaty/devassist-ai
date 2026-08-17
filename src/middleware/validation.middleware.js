const { AppError } = require('./error.middleware');
const {
  isNonEmptyString,
  isValidEmail,
  ALLOWED_SEVERITIES,
  ALLOWED_STATUSES,
} = require('../utils/validators');

function validateRegister(req, _res, next) {
  const { name, email, password } = req.body || {};
  const errors = [];

  if (!isNonEmptyString(name, 2)) errors.push('name must be at least 2 characters');
  if (!isValidEmail(email)) errors.push('email must be a valid email address');
  if (!isNonEmptyString(password, 8)) errors.push('password must be at least 8 characters');

  if (errors.length) {
    return next(new AppError(errors.join('; '), 400, 'VALIDATION_ERROR'));
  }
  next();
}

function validateLogin(req, _res, next) {
  const { email, password } = req.body || {};
  const errors = [];

  if (!isValidEmail(email)) errors.push('email must be a valid email address');
  if (!isNonEmptyString(password)) errors.push('password is required');

  if (errors.length) {
    return next(new AppError(errors.join('; '), 400, 'VALIDATION_ERROR'));
  }
  next();
}

function validateCreateIssue(req, _res, next) {
  const { title, description, severity } = req.body || {};
  const errors = [];

  if (!isNonEmptyString(title, 3)) errors.push('title must be at least 3 characters');
  if (!isNonEmptyString(description, 10)) {
    errors.push('description must be at least 10 characters');
  }
  if (severity !== undefined && !ALLOWED_SEVERITIES.includes(severity)) {
    errors.push(`severity must be one of: ${ALLOWED_SEVERITIES.join(', ')}`);
  }

  if (errors.length) {
    return next(new AppError(errors.join('; '), 400, 'VALIDATION_ERROR'));
  }
  next();
}

function validateUpdateIssue(req, _res, next) {
  const { title, description, severity, status } = req.body || {};
  const errors = [];

  if (title !== undefined && !isNonEmptyString(title, 3)) {
    errors.push('title must be at least 3 characters');
  }
  if (description !== undefined && !isNonEmptyString(description, 10)) {
    errors.push('description must be at least 10 characters');
  }
  if (severity !== undefined && !ALLOWED_SEVERITIES.includes(severity)) {
    errors.push(`severity must be one of: ${ALLOWED_SEVERITIES.join(', ')}`);
  }
  if (status !== undefined && !ALLOWED_STATUSES.includes(status)) {
    errors.push(`status must be one of: ${ALLOWED_STATUSES.join(', ')}`);
  }

  if (errors.length) {
    return next(new AppError(errors.join('; '), 400, 'VALIDATION_ERROR'));
  }
  next();
}

module.exports = {
  validateRegister,
  validateLogin,
  validateCreateIssue,
  validateUpdateIssue,
};
