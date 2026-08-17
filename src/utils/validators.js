const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isNonEmptyString(value, minLength = 1) {
  return typeof value === 'string' && value.trim().length >= minLength;
}

function isValidEmail(value) {
  return isNonEmptyString(value) && EMAIL_REGEX.test(value.trim());
}

const ALLOWED_SEVERITIES = ['low', 'medium', 'high', 'critical'];
const ALLOWED_STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

module.exports = {
  isNonEmptyString,
  isValidEmail,
  ALLOWED_SEVERITIES,
  ALLOWED_STATUSES,
};
