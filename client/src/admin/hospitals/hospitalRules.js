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
