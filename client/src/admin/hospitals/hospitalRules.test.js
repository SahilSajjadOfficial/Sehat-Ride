import { describe, it, expect } from 'vitest';
import {
  matchesFilters, unitCounts, parsePosition, positionToText, validateHospital, splitCoordinatePair,
} from './hospitalRules.js';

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

describe('parsePosition', () => {
  it('reads two numbers typed as text', () => {
    expect(parsePosition({ lat: '34.01', lng: ' 71.57 ' })).toEqual({ lat: 34.01, lng: 71.57 });
  });

  it('is null while a box is empty or not a number', () => {
    expect(parsePosition({ lat: '', lng: '71.57' })).toBeNull();
    expect(parsePosition({ lat: '34.0a', lng: '71.57' })).toBeNull();
  });
});

describe('splitCoordinatePair', () => {
  it('splits a pair copied from Google Maps', () => {
    expect(splitCoordinatePair('34.00888, 71.57850')).toEqual({ lat: '34.00888', lng: '71.57850' });
  });

  it('accepts a space instead of a comma, and spaces around', () => {
    expect(splitCoordinatePair('  34.0089 71.5785 ')).toEqual({ lat: '34.0089', lng: '71.5785' });
  });

  it('is null for a single number or other text', () => {
    expect(splitCoordinatePair('34.0089')).toBeNull();
    expect(splitCoordinatePair('Lady Reading Hospital')).toBeNull();
    expect(splitCoordinatePair('34.0089, 71.5785, 5')).toBeNull();
  });
});

describe('positionToText', () => {
  it('rounds a map click to 5 decimals', () => {
    expect(positionToText({ lat: 34.0123456789, lng: 71.5 })).toEqual({ lat: '34.01235', lng: '71.50000' });
  });
});

describe('validateHospital', () => {
  const good = { name: 'Lady Reading Hospital', edTier: '1', lat: '34.0089', lng: '71.5785' };

  it('accepts a complete form', () => {
    expect(validateHospital(good)).toEqual({});
  });

  it('needs a name and a tier (same messages as the design)', () => {
    expect(validateHospital({ ...good, name: '   ', edTier: '' })).toEqual({
      name: 'Enter the hospital name',
      edTier: 'Choose an ED tier',
    });
  });

  it('asks for a pin when no location is set', () => {
    expect(validateHospital({ ...good, lat: '', lng: '' }).location).toBe('Click the map to set the location');
  });

  it('rejects text that is not a number', () => {
    expect(validateHospital({ ...good, lat: 'abc' }).location).toBe('Enter numbers for latitude and longitude');
  });

  it('rejects a point outside Peshawar (Lahore)', () => {
    expect(validateHospital({ ...good, lat: '31.52', lng: '74.36' }).location)
      .toBe('Those coordinates are outside Peshawar');
  });

  it('accepts the edges of the Peshawar box', () => {
    expect(validateHospital({ ...good, lat: '33.8', lng: '71.8' })).toEqual({});
  });
});
