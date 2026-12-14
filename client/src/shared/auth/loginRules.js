// Login form rules. Messages come from docs/ui/screens/Login.png.
// Each function returns '' when the value is fine, or the error message to show.
// Login has no strength rules: it only checks that the fields are filled in correctly.
// Phone helpers (cleanPhone, formatPhone, toServerPhone) are shared with signup: see signupRules.js.

// digits = the 10 digits after +92, e.g. "3001234567".
export function validateLoginPhone(digits) {
  if (!digits) return 'Enter your mobile number';
  if (digits[0] !== '3') return 'Pakistani mobile numbers start with 3';
  if (digits.length < 10) return 'Number is too short. It needs 10 digits after +92';
  return '';
}

export function validateLoginPassword(password) {
  return password ? '' : 'Enter your password';
}
