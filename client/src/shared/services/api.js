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

// One browser = one login, shared by all its tabs (localStorage). If another tab logs in as someone
// else or logs out, reload this tab so it shows the page for the new login (RequireRole decides)
// instead of the old user's page. The "storage" event only fires in the OTHER tabs.
// (typeof check: the tests run without a browser window.)
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === SESSION_KEY) window.location.reload();
  });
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

  // An admin banned this account while it was logged in: sign out and show the banned screen.
  // (api.js is not a React component, so it changes the page with window.location.)
  if (response.status === 403 && data.code === 'banned' && session) {
    clearSession();
    window.location.assign(`/${session.user.role}/banned`);
  }

  if (!response.ok) {
    const error = new Error(data.error || 'Something went wrong');
    error.status = response.status;
    error.code = data.code; // e.g. 'banned'
    error.details = data; // everything the server sent, e.g. a rejected driver's reasons
    throw error;
  }
  return data;
}

// ---------- Auth ----------

// Caller signup (driver signup is a separate feature).
export async function register({ fullName, phone, password }) {
  const session = await request('/auth/caller/register', {
    method: 'POST',
    body: { fullName, phone, password },
  });
  saveSession(session);
  return session;
}

// Driver signup: the form plus the document and photo files.
// Uses XMLHttpRequest (not fetch) because only XHR reports upload progress.
// onProgress(0–100) is called while the files are sent. No session is saved:
// a new driver must wait for an admin to approve them before logging in.
export function registerDriver(form, onProgress) {
  const body = new FormData();
  body.append('fullName', form.fullName);
  body.append('phone', form.phone);
  body.append('cnic', form.cnic);
  body.append('licenceNo', form.licenceNo);
  body.append('city', form.city);
  form.equipment.forEach((item) => body.append('equipment', item));
  body.append('password', form.password);
  body.append('cnicFront', form.cnicFront);
  body.append('cnicBack', form.cnicBack);
  body.append('licence', form.licence);
  form.photos.forEach((photo) => body.append('photos', photo));

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/auth/driver/register');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };

    // Never reached the server: same message as request() above (no status = network problem).
    xhr.onerror = () => reject(new Error('Cannot reach the server. Check your internet connection.'));

    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        // empty or non-JSON body → keep {}
      }
      if (xhr.status >= 200 && xhr.status < 300) return resolve(data);
      const error = new Error(data.error || 'Something went wrong');
      error.status = xhr.status;
      reject(error);
    };

    xhr.send(body);
  });
}

// role = which login door: 'caller', 'driver' or 'admin'. Each door only accepts its own role.
export async function login(role, { phone, password }) {
  const session = await request(`/auth/${role}/login`, {
    method: 'POST',
    body: { phone, password },
  });
  saveSession(session);
  return session;
}

export function logout() {
  clearSession();
}

// The page a logged-in user belongs on. The driver dashboard comes in a later feature,
// so for now a driver stays on their login page, which shows "you are logged in".
export function homePathFor(role) {
  if (role === 'caller') return '/caller/dashboard';
  if (role === 'admin') return '/admin';
  return `/${role}/login`;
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

// ---------- Admin (server routes: features/drivers, features/callers; admins only) ----------

// { pending, active }: applications waiting, and approved drivers.
export function getDriverCounts() {
  return request('/drivers/counts');
}

// { active }: callers who are not banned.
export function getCallerCounts() {
  return request('/callers/counts');
}

// approval = 'pending', 'approved' or 'inactive'; left out = every approved or suspended driver.
// Each driver: { id, fullName, phone, city, level, approval, submittedAt }
export function listDrivers(approval) {
  return request(approval ? `/drivers?approval=${approval}` : '/drivers');
}

// One driver's details for the Documents pop-up:
// { id, fullName, phone, cnic, licenceNo, city, level, files: { cnicFront, cnicBack, licence, photos: [] } }
// Each file is a name to pass to getDriverFile().
export function getDriver(id) {
  return request(`/drivers/${id}`);
}

// Downloads one uploaded file and returns a local URL an <img> or link can show.
// Plain <img src="/api/..."> can't be used: it would not send the login token.
// Call URL.revokeObjectURL(url) when it is no longer shown, to free the memory.
export async function getDriverFile(id, name) {
  const session = getSession();
  const response = await fetch(`/api/drivers/${id}/files/${encodeURIComponent(name)}`, {
    headers: session?.token ? { Authorization: `Bearer ${session.token}` } : {},
  });
  if (!response.ok) throw new Error('Could not load this file');
  return URL.createObjectURL(await response.blob());
}

export function approveDriver(id) {
  return request(`/drivers/${id}/approve`, { method: 'PATCH' });
}

// Reject with reasons (ticked list + note). The driver sees them at login and can apply again.
export function rejectDriver(id, { reasons, note }) {
  return request(`/drivers/${id}/reject`, { method: 'PATCH', body: { reasons, note } });
}

// Ban = suspend (approval 'inactive'): the driver is signed out and can't log in.
export function banDriver(id) {
  return request(`/drivers/${id}/ban`, { method: 'PATCH' });
}

export function reinstateDriver(id) {
  return request(`/drivers/${id}/reinstate`, { method: 'PATCH' });
}

// Each caller: { id, fullName, phone, isBanned, joinedAt }
export function listCallers() {
  return request('/callers');
}

export function banCaller(id) {
  return request(`/callers/${id}/ban`, { method: 'PATCH' });
}

export function reinstateCaller(id) {
  return request(`/callers/${id}/reinstate`, { method: 'PATCH' });
}

// ---------- Hospitals (server route: features/hospitals; admins only) ----------

// Each hospital: { id, name, edTier (1–3), isActive, lat, lng, units: [{ id, name, isActive }] }
export function listHospitals() {
  return request('/hospitals');
}

// hospital = { name, edTier, lat, lng, unitIds } — unitIds = the units switched on.
// Returns the saved hospital in the same shape as listHospitals().
export function createHospital(hospital) {
  return request('/hospitals', { method: 'POST', body: hospital });
}

export function updateHospital(id, hospital) {
  return request(`/hospitals/${id}`, { method: 'PUT', body: hospital });
}

// A deactivated hospital is never suggested for emergencies. Nothing is deleted.
export function deactivateHospital(id) {
  return request(`/hospitals/${id}/deactivate`, { method: 'PATCH' });
}

export function reactivateHospital(id) {
  return request(`/hospitals/${id}/reactivate`, { method: 'PATCH' });
}

// Each unit type: { id, name, hospitalCount }
export function listUnitTypes() {
  return request('/hospitals/units');
}

export function createUnitType(name) {
  return request('/hospitals/units', { method: 'POST', body: { name } });
}

export function renameUnitType(id, name) {
  return request(`/hospitals/units/${id}`, { method: 'PUT', body: { name } });
}
