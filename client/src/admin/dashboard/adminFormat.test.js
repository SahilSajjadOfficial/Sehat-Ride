import { describe, it, expect } from 'vitest';
import { timeAgo, initial, matchesSearch, displayPhone, formatDate } from './adminFormat.js';

const now = new Date('2026-12-19T12:00:00Z').getTime();
const before = (ms) => new Date(now - ms).toISOString();

describe('timeAgo', () => {
  it.each([
    [10 * 1000, 'just now'],
    [60 * 1000, '1 minute ago'],
    [5 * 60 * 1000, '5 minutes ago'],
    [2 * 60 * 60 * 1000, '2 hours ago'],
    [24 * 60 * 60 * 1000, '1 day ago'],
    [3 * 24 * 60 * 60 * 1000, '3 days ago'],
  ])('%i ms ago → "%s"', (ms, text) => {
    expect(timeAgo(before(ms), now)).toBe(text);
  });
});

describe('initial', () => {
  it('takes the first letter in capitals', () => {
    expect(initial('imran Ali')).toBe('I');
  });

  it('shows ? when there is no name', () => {
    expect(initial('')).toBe('?');
  });
});

describe('matchesSearch', () => {
  const driver = { fullName: 'Sana Gul', phone: '03001234567' };

  it.each(['', 'sana', 'GUL', '0300', '300 123'])('finds "%s"', (text) => {
    expect(matchesSearch(driver, text)).toBe(true);
  });

  it('skips a person who does not match', () => {
    expect(matchesSearch(driver, 'bilal')).toBe(false);
  });
});

describe('displayPhone', () => {
  it('shows a stored number the way the design does', () => {
    expect(displayPhone('03001234567')).toBe('+92 300 1234567');
  });
});

describe('formatDate', () => {
  it('shows day, short month and year', () => {
    expect(formatDate('2026-12-19T10:00:00Z')).toBe('19 Dec 2026');
  });
});
