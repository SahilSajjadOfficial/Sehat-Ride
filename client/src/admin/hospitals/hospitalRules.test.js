import { describe, it, expect } from 'vitest';
import { matchesFilters, unitCounts } from './hospitalRules.js';

const lrh = {
  name: 'Lady Reading Hospital',
  isActive: true,
  units: [{ name: 'Burn Centre', isActive: true }, { name: 'Stroke Unit', isActive: false }],
};
const clinic = { name: 'City Care Clinic', isActive: false, units: [{ name: 'Maternity', isActive: true }] };

describe('matchesFilters', () => {
  it('keeps everything with no filters', () => {
    expect(matchesFilters(lrh, {})).toBe(true);
    expect(matchesFilters(clinic, {})).toBe(true);
  });

  it('searches the name, ignoring case and spaces around', () => {
    expect(matchesFilters(lrh, { search: '  reading ' })).toBe(true);
    expect(matchesFilters(lrh, { search: 'khyber' })).toBe(false);
  });

  it('filters by Active / Inactive', () => {
    expect(matchesFilters(lrh, { status: 'active' })).toBe(true);
    expect(matchesFilters(clinic, { status: 'active' })).toBe(false);
    expect(matchesFilters(clinic, { status: 'inactive' })).toBe(true);
    expect(matchesFilters(lrh, { status: 'inactive' })).toBe(false);
  });

  it('filters by unit, counting only units that are switched on', () => {
    expect(matchesFilters(lrh, { unit: 'Burn Centre' })).toBe(true);
    expect(matchesFilters(lrh, { unit: 'Stroke Unit' })).toBe(false); // switched off
    expect(matchesFilters(lrh, { unit: 'Maternity' })).toBe(false); // not listed
  });

  it('needs every filter to pass', () => {
    expect(matchesFilters(lrh, { search: 'lady', status: 'active', unit: 'Burn Centre' })).toBe(true);
    expect(matchesFilters(lrh, { search: 'lady', status: 'inactive', unit: 'Burn Centre' })).toBe(false);
  });
});

describe('unitCounts', () => {
  it('lists each unit once, A to Z, counting hospitals where it is switched on', () => {
    expect(unitCounts([lrh, clinic, lrh])).toEqual([
      { name: 'Burn Centre', count: 2 },
      { name: 'Maternity', count: 1 },
      { name: 'Stroke Unit', count: 0 }, // listed, but switched off everywhere
    ]);
  });

  it('is empty when there are no hospitals', () => {
    expect(unitCounts([])).toEqual([]);
  });
});
