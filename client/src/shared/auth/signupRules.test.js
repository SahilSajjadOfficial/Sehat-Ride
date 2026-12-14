import { describe, it, expect } from 'vitest';
import {
  validateFullName,
  cleanPhone,
  formatPhone,
  phoneStartError,
  validatePhone,
  toServerPhone,
  passwordChecks,
  passwordStrength,
  validatePassword,
  validateConfirm,
} from './signupRules.js';

describe('full name', () => {
  it.each([
    ['', 'Enter your full name'],
    ['   ', 'Enter your full name'],
    ['Ayesha123', 'Use letters and spaces only'],
    ['Al', 'Name is too short'],
    ['Ayesha Khan', ''],
  ])('"%s" → "%s"', (name, message) => {
    expect(validateFullName(name)).toBe(message);
  });
});

describe('phone', () => {
  it('keeps only digits, at most 10', () => {
    expect(cleanPhone('300-12a34 5678999')).toBe('3001234567');
  });

  it('formats as 3XX XXXXXXX', () => {
    expect(formatPhone('300')).toBe('300');
    expect(formatPhone('30012')).toBe('300 12');
    expect(formatPhone('3001234567')).toBe('300 1234567');
  });

  it('flags a wrong first digit straight away', () => {
    expect(phoneStartError('4')).toBe('Pakistani mobile numbers start with 3, e.g. 300 1234567');
    expect(phoneStartError('3')).toBe('');
    expect(phoneStartError('')).toBe('');
  });

  it.each([
    ['', 'Enter your phone number'],
    ['4123456789', 'Pakistani mobile numbers start with 3, e.g. 300 1234567'],
    ['30012345', 'Number is too short. It needs 10 digits after +92'],
    ['3001234567', ''],
  ])('"%s" → "%s"', (digits, message) => {
    expect(validatePhone(digits)).toBe(message);
  });

  it('adds the leading 0 for the server', () => {
    expect(toServerPhone('3001234567')).toBe('03001234567');
  });
});

describe('password', () => {
  it('lists which rules are met', () => {
    expect(passwordChecks('abc1')).toEqual({ length: false, cases: false, number: true, symbol: false });
    expect(passwordChecks('SehatRide@1')).toEqual({ length: true, cases: true, number: true, symbol: true });
  });

  it.each([
    ['', ''],
    ['Ab@123', 'Weak'],       // under 8 is always Weak
    ['abcdefgh', 'Weak'],     // 8+ but no extra rule
    ['abcdefg1', 'Fair'],     // 8+ and one extra rule
    ['Abcdefg1', 'Good'],     // 8+ and two extra rules
    ['SehatRide@1', 'Strong'], // all four rules
  ])('"%s" is %s', (password, strength) => {
    expect(passwordStrength(password)).toBe(strength);
  });

  it('accepts Good and Strong only', () => {
    const tooWeak = 'Password is too weak. Meet at least 3 of the rules, including 8+ characters';
    expect(validatePassword('')).toBe('Create a password');
    expect(validatePassword('Ab@123')).toBe(tooWeak);
    expect(validatePassword('abcdefg1')).toBe(tooWeak);
    expect(validatePassword('Abcdefg1')).toBe('');
    expect(validatePassword('SehatRide@1')).toBe('');
  });
});

describe('confirm password', () => {
  it.each([
    ['', 'Re-enter your password'],
    ['SehatRide@2', "Passwords don't match"],
    ['SehatRide@1', ''],
  ])('"%s" → "%s"', (confirm, message) => {
    expect(validateConfirm('SehatRide@1', confirm)).toBe(message);
  });
});
