import { describe, it, expect } from 'vitest';
import { validateLoginPassword, validateLoginPhone } from './loginRules.js';

describe('login phone', () => {
  it.each([
    ['', 'Enter your mobile number'],
    ['4123456789', 'Pakistani mobile numbers start with 3'],
    ['30012345', 'Number is too short. It needs 10 digits after +92'],
    ['3001234567', ''],
  ])('"%s" → "%s"', (digits, message) => {
    expect(validateLoginPhone(digits)).toBe(message);
  });
});

describe('login password', () => {
  it('only checks that it is filled in (no strength rules)', () => {
    expect(validateLoginPassword('')).toBe('Enter your password');
    expect(validateLoginPassword('x')).toBe('');
  });
});
