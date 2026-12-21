import { describe, it, expect } from 'vitest';
import {
  ambulanceLevel,
  attentionSummary,
  checkFile,
  cleanCnic,
  DOCUMENT_TYPES,
  formatCnic,
  formatFileSize,
  missingDocumentError,
  PHOTO_TYPES,
  validateCity,
  validateCnic,
  validateEquipment,
  validateLicence,
  validatePhotos,
} from './driverSignupRules.js';

const MB = 1024 * 1024;

describe('CNIC', () => {
  it('keeps only digits, at most 13', () => {
    expect(cleanCnic('35202-1234567-1')).toBe('3520212345671');
    expect(cleanCnic('35202abc12345678999')).toBe('3520212345678');
  });

  it('adds dashes as you type: 00000-0000000-0', () => {
    expect(formatCnic('352')).toBe('352');
    expect(formatCnic('35202')).toBe('35202');
    expect(formatCnic('3520212')).toBe('35202-12');
    expect(formatCnic('352021234567')).toBe('35202-1234567');
    expect(formatCnic('3520212345671')).toBe('35202-1234567-1');
  });

  it('needs exactly 13 digits', () => {
    expect(validateCnic('')).toBe('Enter your CNIC number');
    expect(validateCnic('3520212345')).toBe('CNIC must be 13 digits');
    expect(validateCnic('3520212345671')).toBe('');
  });
});

describe('licence and city', () => {
  it('licence cannot be blank', () => {
    expect(validateLicence('   ')).toBe('Enter your driving licence number');
    expect(validateLicence('LHR-12345')).toBe('');
  });

  it('city must be chosen', () => {
    expect(validateCity('')).toBe('Select your city');
    expect(validateCity('Peshawar')).toBe('');
  });
});

describe('equipment → BLS / ALS', () => {
  it('nothing ticked defaults to BLS but is an error', () => {
    expect(ambulanceLevel([])).toBe('BLS');
    expect(validateEquipment([])).toBe('Tick at least one item');
  });

  it('some items without monitor + paramedic is still BLS', () => {
    expect(ambulanceLevel(['oxygen', 'stretcher'])).toBe('BLS');
    expect(ambulanceLevel(['defibrillator'])).toBe('BLS');
    expect(ambulanceLevel(['paramedic'])).toBe('BLS');
    expect(validateEquipment(['oxygen'])).toBe('');
  });

  it('defibrillator + paramedic together make it ALS', () => {
    expect(ambulanceLevel(['oxygen', 'defibrillator', 'paramedic'])).toBe('ALS');
  });
});

describe('files', () => {
  it('accepts a small JPG, PNG or PDF document', () => {
    expect(checkFile({ type: 'image/jpeg', size: 1 * MB }, DOCUMENT_TYPES)).toBeNull();
    expect(checkFile({ type: 'application/pdf', size: 5 * MB }, DOCUMENT_TYPES)).toBeNull();
  });

  it('rejects a file over 5 MB', () => {
    expect(checkFile({ type: 'image/png', size: 5 * MB + 1 }, DOCUMENT_TYPES).title).toBe('File is too large');
  });

  it('rejects a wrong file type', () => {
    expect(checkFile({ type: 'text/plain', size: 100 }, DOCUMENT_TYPES).title).toBe('This file type is not allowed');
    // Ambulance photos must be pictures, not PDFs.
    expect(checkFile({ type: 'application/pdf', size: 100 }, PHOTO_TYPES).detail).toBe('Use a JPG or PNG file.');
  });

  it('shows sizes in MB or KB', () => {
    expect(formatFileSize(1.4 * MB)).toBe('1.4 MB');
    expect(formatFileSize(30 * 1024)).toBe('30 KB');
  });

  it('names the missing document', () => {
    expect(missingDocumentError('driving licence')).toBe('Please upload your driving licence');
  });

  it('needs at least 2 ambulance photos', () => {
    expect(validatePhotos(1)).toBe('Add at least 2 ambulance photos');
    expect(validatePhotos(2)).toBe('');
  });
});

describe('attention summary', () => {
  it('matches the design wording', () => {
    expect(attentionSummary(3, 1)).toBe('3 fields and 1 document need your attention');
  });

  it('uses "needs" for exactly one problem', () => {
    expect(attentionSummary(1, 0)).toBe('1 field needs your attention');
    expect(attentionSummary(0, 1)).toBe('1 document needs your attention');
  });

  it('is empty when nothing is wrong', () => {
    expect(attentionSummary(0, 0)).toBe('');
  });
});
