// Signup form rules. Messages come from docs/ui/screens/Create account — all states.png.
// Each validate function returns '' when the value is fine, or the error message to show.
// The server checks the same rules again (server/src/features/auth/routes.js).

// ---------- Full name ----------

export function validateFullName(value) {
  const name = value.trim();
  if (!name) return 'Enter your full name';
  if (!/^[A-Za-z ]+$/.test(name)) return 'Use letters and spaces only';
  if (name.length < 3) return 'Name is too short';
  if (name.length > 100) return 'Name is too long';
  return '';
}

// ---------- Phone (the 10 digits after +92, e.g. "3001234567") ----------

// Keeps only digits, at most 10, so letters and extra digits can't be typed.
export function cleanPhone(input) {
  return input.replace(/\D/g, '').slice(0, 10);
}

// "3001234567" → "300 1234567" (how the field shows it).
export function formatPhone(digits) {
  return digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits;
}

// A number that doesn't start with 3 is certainly wrong, so this is shown while typing.
export function phoneStartError(digits) {
  return digits && digits[0] !== '3' ? 'Pakistani mobile numbers start with 3, e.g. 300 1234567' : '';
}

export function validatePhone(digits) {
  if (!digits) return 'Enter your phone number';
  if (phoneStartError(digits)) return phoneStartError(digits);
  if (digits.length < 10) return 'Number is too short. It needs 10 digits after +92';
  return '';
}

// The server stores numbers as 11 digits starting with 0: "3001234567" → "03001234567".
export function toServerPhone(digits) {
  return `0${digits}`;
}

// ---------- Password ----------

// The 4 rules shown in the checklist under the password field.
export function passwordChecks(password) {
  return {
    length: password.length >= 8,
    cases: /[A-Z]/.test(password) && /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };
}

// '' (empty), 'Weak', 'Fair', 'Good' or 'Strong'.
// Under 8 characters is always Weak; after that, each extra rule met adds one level.
export function passwordStrength(password) {
  if (!password) return '';
  const checks = passwordChecks(password);
  if (!checks.length) return 'Weak';
  const extras = [checks.cases, checks.number, checks.symbol].filter(Boolean).length;
  return ['Weak', 'Fair', 'Good', 'Strong'][extras];
}

export function validatePassword(password) {
  if (!password) return 'Create a password';
  if (password.length > 72) return 'Password must be at most 72 characters';
  const strength = passwordStrength(password);
  if (strength === 'Weak' || strength === 'Fair') {
    return 'Password is too weak. Meet at least 3 of the rules, including 8+ characters';
  }
  return '';
}

// ---------- Confirm password ----------

export function validateConfirm(password, confirm) {
  if (!confirm) return 'Re-enter your password';
  if (confirm !== password) return "Passwords don't match";
  return '';
}
