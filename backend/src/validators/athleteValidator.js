const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

const isNonEmptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0;

const validateEmail = (email) => isNonEmptyString(email) && EMAIL_REGEX.test(email.trim());

/**
 * Validates the body of POST /api/athletes/register.
 * Returns { valid, errors }.
 */
const validateAthleteRegistration = (data = {}) => {
  const errors = [];

  if (!isNonEmptyString(data.name)) {
    errors.push('Name is required');
  } else if (data.name.trim().length < 2 || data.name.trim().length > 100) {
    errors.push('Name must be between 2 and 100 characters');
  }

  if (!isNonEmptyString(data.email)) {
    errors.push('Email is required');
  } else if (!validateEmail(data.email)) {
    errors.push('Email is not valid');
  }

  if (typeof data.password !== 'string' || data.password.length === 0) {
    errors.push('Password is required');
  } else if (
    data.password.length < MIN_PASSWORD_LENGTH ||
    data.password.length > MAX_PASSWORD_LENGTH
  ) {
    errors.push(
      'Password must be between ' + MIN_PASSWORD_LENGTH + ' and ' + MAX_PASSWORD_LENGTH + ' characters'
    );
  }

  if (!isNonEmptyString(data.sport)) {
    errors.push('Sport is required');
  }

  if (data.age !== undefined && data.age !== null && data.age !== '') {
    const age = Number(data.age);
    if (!Number.isInteger(age) || age < 5 || age > 100) {
      errors.push('Age must be a whole number between 5 and 100');
    }
  }

  return { valid: errors.length === 0, errors };
};

/**
 * Validates the body of POST /api/athletes/login.
 */
const validateLogin = (data = {}) => {
  const errors = [];

  if (!isNonEmptyString(data.email)) {
    errors.push('Email is required');
  } else if (!validateEmail(data.email)) {
    errors.push('Email is not valid');
  }

  if (typeof data.password !== 'string' || data.password.length === 0) {
    errors.push('Password is required');
  }

  return { valid: errors.length === 0, errors };
};

module.exports = {
  validateAthleteRegistration,
  validateLogin,
};