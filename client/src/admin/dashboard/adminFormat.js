// Small text helpers for the admin pages.
import { formatPhone } from '../../shared/auth/signupRules.js';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

// "submitted 2 hours ago" in the design. now is passed in so tests get a fixed time.
export function timeAgo(date, now = Date.now()) {
  const ms = now - new Date(date).getTime();
  if (ms < MINUTE) return 'just now';
  if (ms < HOUR) return plural(Math.floor(ms / MINUTE), 'minute');
  if (ms < DAY) return plural(Math.floor(ms / HOUR), 'hour');
  return plural(Math.floor(ms / DAY), 'day');
}

function plural(count, unit) {
  return `${count} ${unit}${count === 1 ? '' : 's'} ago`;
}

// The letter in the grey circle: "Imran Ali" → "I".
export function initial(name) {
  return name?.trim()[0]?.toUpperCase() ?? '?';
}

// Search box: keeps people whose name or phone contains the text (case and spaces ignored).
export function matchesSearch(person, text) {
  const query = text.trim().toLowerCase();
  if (!query) return true;
  const digits = query.replace(/\s/g, '');
  return person.fullName.toLowerCase().includes(query) || person.phone.includes(digits);
}

// "03001234567" (as stored) → "+92 300 1234567" (as in the design).
export function displayPhone(phone) {
  return `+92 ${formatPhone(phone.slice(1))}`;
}

// "2026-12-19T10:00:00Z" → "19 Dec 2026" (Registered date in the driver details).
export function formatDate(date) {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
