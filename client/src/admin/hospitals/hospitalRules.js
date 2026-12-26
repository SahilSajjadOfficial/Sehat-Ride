// Small pure functions for the Hospitals page, kept here so Vitest can test them without a browser.

// Does this hospital pass the search box and the filter chips?
// filters = { search: text, status: 'all' | 'active' | 'inactive', unit: unit name or '' }
// The unit filter only counts units that are switched on ("Has Burn Centre" = can treat burns now).
export function matchesFilters(hospital, { search = '', status = 'all', unit = '' }) {
  const query = search.trim().toLowerCase();
  if (query && !hospital.name.toLowerCase().includes(query)) return false;
  if (status === 'active' && !hospital.isActive) return false;
  if (status === 'inactive' && hospital.isActive) return false;
  if (unit && !hospital.units.some((u) => u.name === unit && u.isActive)) return false;
  return true;
}

// The unit filter's choices: every unit name used by any hospital, A→Z, with how many
// hospitals have it switched on. → [{ name: 'Burn Centre', count: 1 }, ...]
export function unitCounts(hospitals) {
  const counts = new Map();
  for (const hospital of hospitals) {
    for (const unit of hospital.units) {
      counts.set(unit.name, (counts.get(unit.name) ?? 0) + (unit.isActive ? 1 : 0));
    }
  }
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// ---------- Add / Edit hospital form ----------

// The ED tier choices. Meaning agreed for Feature 4 (written up in docs/notes.md).
export const TIER_LABELS = {
  1: 'Tier 1 — full emergency',
  2: 'Tier 2 — general emergency',
  3: 'Tier 3 — stabilise only',
};

// The area a hospital must be inside. Same box as server/src/features/hospitals/routes.js.
export const PESHAWAR_BOUNDS = { minLat: 33.8, maxLat: 34.2, minLng: 71.3, maxLng: 71.8 };

// The lat/lng boxes hold text (so the admin can type freely). Returns { lat, lng } when both
// are numbers, else null. The map pin follows this, so typing moves the pin.
export function parsePosition({ lat, lng }) {
  if (String(lat).trim() === '' || String(lng).trim() === '') return null;
  const position = { lat: Number(lat), lng: Number(lng) };
  return Number.isFinite(position.lat) && Number.isFinite(position.lng) ? position : null;
}

// Google Maps copies a place as ONE piece of text: "34.00888, 71.57850" (latitude first).
// If the admin pastes that into either box, this splits it so both boxes are filled.
// Returns { lat, lng } as text, or null if the text is not a pair of numbers.
export function splitCoordinatePair(text) {
  const match = text.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)$/);
  return match ? { lat: match[1], lng: match[2] } : null;
}

export function insidePeshawar({ lat, lng }) {
  return lat >= PESHAWAR_BOUNDS.minLat && lat <= PESHAWAR_BOUNDS.maxLat
    && lng >= PESHAWAR_BOUNDS.minLng && lng <= PESHAWAR_BOUNDS.maxLng;
}

// A point picked on the map → the text for the boxes. 5 decimals ≈ 1 metre, plenty for a hospital.
export function positionToText({ lat, lng }) {
  return { lat: lat.toFixed(5), lng: lng.toFixed(5) };
}

// Checks the form like the server does. form = { name, edTier ('' or '1'–'3'), lat, lng }.
// Returns { name, edTier, location } with a message for each field that is wrong ({} = all good).
export function validateHospital(form) {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Enter the hospital name';
  if (!TIER_LABELS[form.edTier]) errors.edTier = 'Choose an ED tier';

  const bothEmpty = String(form.lat).trim() === '' && String(form.lng).trim() === '';
  const position = parsePosition(form);
  if (bothEmpty) errors.location = 'Click the map to set the location';
  else if (!position) errors.location = 'Enter numbers for latitude and longitude';
  else if (!insidePeshawar(position)) errors.location = 'Those coordinates are outside Peshawar';
  return errors;
}
