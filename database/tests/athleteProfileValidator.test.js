const {
  validateProfileUpdate,
  validatePasswordChange,
} = require('../validators/athleteValidator');

describe('validateProfileUpdate', () => {
  test('accepts a single changed field and trims it', () => {
    const result = validateProfileUpdate({ name: '  Arjun Sharma  ' });

    expect(result.valid).toBe(true);
    expect(result.updates).toEqual({ name: 'Arjun Sharma' });
  });

  test('accepts all editable fields together', () => {
    const result = validateProfileUpdate({
      name: 'Arjun Sharma',
      sport: 'Cricket',
      location: 'Jaipur',
      age: '19',
    });

    expect(result.valid).toBe(true);
    expect(result.updates).toEqual({
      name: 'Arjun Sharma',
      sport: 'Cricket',
      location: 'Jaipur',
      age: 19,
    });
  });

  test('age null clears the age', () => {
    const result = validateProfileUpdate({ age: null });

    expect(result.valid).toBe(true);
    expect(result.updates).toEqual({ age: null });
  });

  test('empty location is allowed and clears it', () => {
    const result = validateProfileUpdate({ location: '' });

    expect(result.valid).toBe(true);
    expect(result.updates).toEqual({ location: '' });
  });

  test('rejects fields that cannot be updated', () => {
    const result = validateProfileUpdate({ name: 'Arjun', email: 'x@y.com' });

    expect(result.valid).toBe(false);
    expect(result.updates).toEqual({});
  });

  test('rejects passwordHash and performanceScore changes', () => {
    expect(validateProfileUpdate({ passwordHash: 'abc' }).valid).toBe(false);
    expect(validateProfileUpdate({ performanceScore: 100 }).valid).toBe(false);
  });

  test('rejects an empty body', () => {
    expect(validateProfileUpdate({}).valid).toBe(false);
  });

  test.each([undefined, null, 'text', 5, []])('rejects a non-object body %p', (body) => {
    expect(validateProfileUpdate(body).valid).toBe(false);
  });

  test.each(['', '   ', 'A', 123])('rejects invalid name %p', (name) => {
    expect(validateProfileUpdate({ name }).valid).toBe(false);
  });

  test.each([4, 101, 20.5, 'abc'])('rejects invalid age %p', (age) => {
    expect(validateProfileUpdate({ age }).valid).toBe(false);
  });

  test('rejects an empty sport', () => {
    expect(validateProfileUpdate({ sport: '  ' }).valid).toBe(false);
  });

  test('rejects a non-text location', () => {
    expect(validateProfileUpdate({ location: 55 }).valid).toBe(false);
  });
});

describe('validatePasswordChange', () => {
  test('accepts a valid change', () => {
    expect(
      validatePasswordChange({ currentPassword: 'oldpass1', newPassword: 'newpass1' }).valid
    ).toBe(true);
  });

  test('requires the current password', () => {
    expect(validatePasswordChange({ newPassword: 'newpass1' }).valid).toBe(false);
  });

  test('requires the new password', () => {
    expect(validatePasswordChange({ currentPassword: 'oldpass1' }).valid).toBe(false);
  });

  test('rejects a short new password', () => {
    expect(
      validatePasswordChange({ currentPassword: 'oldpass1', newPassword: '12345' }).valid
    ).toBe(false);
  });

  test('rejects a new password equal to the current one', () => {
    expect(
      validatePasswordChange({ currentPassword: 'samepass', newPassword: 'samepass' }).valid
    ).toBe(false);
  });

  test('rejects non-string passwords', () => {
    expect(
      validatePasswordChange({ currentPassword: 123456, newPassword: 654321 }).valid
    ).toBe(false);
  });

  test('handles a missing body', () => {
    expect(validatePasswordChange(undefined).valid).toBe(false);
    expect(validatePasswordChange(null).valid).toBe(false);
  });
});