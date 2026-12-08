// All REST calls to the server go through this file.

const SESSION_KEY = 'sehatride.session';

// ---------- Session (token + user) saved in the browser ----------

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null; // missing or broken value → treat as logged out
  }
}

export function saveSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

// ---------- One helper for every request ----------

// Adds the token, sends JSON, and turns server errors into a normal Error with the server's message.
async function request(path, { method = 'GET', body } = {}) {
  const session = getSession();
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (session?.token) headers.Authorization = `Bearer ${session.token}`;

  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the server. Check your internet connection.');
  }

  const data = await response.json().catch(() => ({}));

  // Our token was rejected (expired or fake): forget it so the user logs in again.
  if (response.status === 401 && session) clearSession();

  if (!response.ok) {
    const error = new Error(data.error || 'Something went wrong');
    error.status = response.status;
    throw error;
  }
  return data;
}

// ---------- Auth ----------

export async function register({ fullName, phone, password }) {
  const session = await request('/auth/register', {
    method: 'POST',
    body: { fullName, phone, password },
  });
  saveSession(session);
  return session;
}

export async function login({ phone, password }) {
  const session = await request('/auth/login', { method: 'POST', body: { phone, password } });
  saveSession(session);
  return session;
}

// Separate door for admins (the public login refuses admin accounts).
export async function adminLogin({ phone, password }) {
  const session = await request('/auth/admin/login', { method: 'POST', body: { phone, password } });
  saveSession(session);
  return session;
}

export function logout() {
  clearSession();
}

// ---------- Caller profile ----------

export function getProfile() {
  return request('/profile');
}

export async function updateProfile({ fullName, phone }) {
  const user = await request('/profile', { method: 'PUT', body: { fullName, phone } });
  saveSession({ ...getSession(), user }); // keep the saved name/phone up to date
  return user;
}

export function changePassword({ currentPassword, newPassword }) {
  return request('/profile/password', {
    method: 'PUT',
    body: { currentPassword, newPassword },
  });
}
