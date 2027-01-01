
import { randomUUID, randomInt } from 'node:crypto';
import { DomainError } from './errors.js';

// Characters that are easy to read and distinguish.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Generate a unique ID.
export function newId() {
  return randomUUID();
}

// Generate a short, readable booking reference.
export function newReference(length = 8) {
  if (!Number.isSafeInteger(length) || length < 1 || length > 32) {
    throw new DomainError(
      'Reference length must be a whole number between 1 and 32.',
      'VALIDATION'
    );
  }

  let reference = '';

  for (let i = 0; i < length; i++) {
    const index = randomInt(ALPHABET.length);
    reference += ALPHABET[index];
  }

  return reference;
}

// Backward-compatible name used by bookingService.js.
export const referenceCode = newReference;