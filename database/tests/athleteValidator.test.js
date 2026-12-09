const {
  validateAthleteRegistration,
  validateLogin,
} = require('../validators/athleteValidator');

describe('validateAthleteRegistration', () => {
  const valid = {
    name: 'Arjun Sharma',
    email: 'arjun@example.com',
    password: 'secret123',
    sport: 'Cricket',
    location: 'Jaipur',
    age: 19,
  };

  test('accepts a valid registration', () => {
    expect(validateAthleteRegistration(valid)).toEqual({ valid: true, errors: [] });
  });

  test('accepts registration without optional age and location', () => {
    const data = { ...valid };
    delete data.age;
    delete data.location;
    expect(validateAthleteRegistration(data).valid).toBe(true);
  });

  test.each(['name', 'email', 'password', 'sport'])('rejects a missing %s', (field) => {
    const data = { ...valid };
    delete data[field];
    const result = validateAthleteRegistration(data);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  test('rejects an invalid email', () => {
    expect(validateAthleteRegistration({ ...valid, email: 'not-an-email' }).valid).toBe(false);
  });

  test('rejects a short password', () => {
    expect(validateAthleteRegistration({ ...valid, password: '12345' }).valid).toBe(false);
  });

  test('rejects a non-string password', () => {
    expect(validateAthleteRegistration({ ...valid, password: 123456 }).valid).toBe(false);
  });

  test.each([4, 101, 20.5, 'abc'])('rejects invalid age %p', (age) => {
    expect(validateAthleteRegistration({ ...valid, age }).valid).toBe(false);
  });

  test('handles a missing body', () => {
    expect(validateAthleteRegistration(undefined).valid).toBe(false);
  });
});

describe('validateLogin', () => {
  test('accepts email and password', () => {
    expect(validateLogin({ email: 'a@b.com', password: 'x' }).valid).toBe(true);
  });

  test('rejects missing password', () => {
    expect(validateLogin({ email: 'a@b.com' }).valid).toBe(false);
  });

  test('rejects invalid email', () => {
    expect(validateLogin({ email: 'nope', password: 'x' }).valid).toBe(false);
  });

  test('handles a missing body', () => {
    expect(validateLogin(undefined).valid).toBe(false);
  });
});