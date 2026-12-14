const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

const isNonEmptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0;

const validateEmail = (email) => isNonEmptyString(email) && EMAIL_REGEX.test(email.trim());

const passwordLengthError = () =>
  'Password must be between ' + MIN_PASSWORD_LENGTH + ' and ' + MAX_PASSWORD_LENGTH + ' characters';

const isValidAge = (value) => {
  const age = Number(value);
  return Number.isInteger(age) && age >= 5 && age <= 100;
};

const isBlank = (value) => value === undefined || value === null || value === '';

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
    errors.push(passwordLengthError());
  }

  if (!isNonEmptyString(data.sport)) {
    errors.push('Sport is required');
  }

  if (!isBlank(data.age) && !isValidAge(data.age)) {
    errors.push('Age must be a whole number between 5 and 100');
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

/**
 * Validates the body of PATCH /api/athletes/:id (profile update).
 * Only name, sport, location and age can be changed; email cannot.
 * Send only the fields that change. age: null clears the age.
 * Returns { valid, errors, updates } where updates holds the cleaned values.
 */
const validateProfileUpdate = (data) => {
  const errors = [];
  const updates = {};

  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return { valid: false, errors: ['Request body must be an object'], updates };
  }

  const allowed = ['name', 'sport', 'location', 'age'];
  const unknown = Object.keys(data).filter((key) => !allowed.includes(key));

  if (unknown.length > 0) {
    errors.push('These fields cannot be updated: ' + unknown.join(', '));
  }

  if ('name' in data) {
    if (!isNonEmptyString(data.name)) {
      errors.push('Name cannot be empty');
    } else if (data.name.trim().length < 2 || data.name.trim().length > 100) {
      errors.push('Name must be between 2 and 100 characters');
    } else {
      updates.name = data.name.trim();
    }
  }

  if ('sport' in data) {
    if (!isNonEmptyString(data.sport)) {
      errors.push('Sport cannot be empty');
    } else {
      updates.sport = data.sport.trim();
    }
  }

  if ('location' in data) {
    if (data.location !== null && typeof data.location !== 'string') {
      errors.push('Location must be text');
    } else if (typeof data.location === 'string' && data.location.trim().length > 100) {
      errors.push('Location must be at most 100 characters');
    } else {
      updates.location = (data.location || '').trim();
    }
  }

  if ('age' in data) {
    if (isBlank(data.age)) {
      updates.age = null;
    } else if (!isValidAge(data.age)) {
      errors.push('Age must be a whole number between 5 and 100');
    } else {
      updates.age = Number(data.age);
    }
  }

  if (errors.length === 0 && Object.keys(updates).length === 0) {
    errors.push('Nothing to update');
  }

  return { valid: errors.length === 0, errors, updates: errors.length === 0 ? updates : {} };
};

/**
 * Validates the body of POST /api/athletes/:id/password.
 */
const validatePasswordChange = (data = {}) => {
  const errors = [];
  const body = data || {};

  if (typeof body.currentPassword !== 'string' || body.currentPassword.length === 0) {
    errors.push('Current password is required');
  }

  if (typeof body.newPassword !== 'string' || body.newPassword.length === 0) {
    errors.push('New password is required');
  } else if (
    body.newPassword.length < MIN_PASSWORD_LENGTH ||
    body.newPassword.length > MAX_PASSWORD_LENGTH
  ) {
    errors.push('New password must be between ' + MIN_PASSWORD_LENGTH + ' and ' + MAX_PASSWORD_LENGTH + ' characters');
  } else if (body.newPassword === body.currentPassword) {
    errors.push('New password must be different from the current password');
  }

  return { valid: errors.length === 0, errors };
};

module.exports = {
  validateAthleteRegistration,
  validateLogin,
  validateProfileUpdate,
  validatePasswordChange,
};