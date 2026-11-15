// Build 1: the domain core, running entirely in memory.
// No server, no database. Just objects, Maps and rules.
// The API (Build 4) uses src/services/ and src/repositories/ instead. This file
// stays for `npm run demo` and shares its input rules via validation.js.



import { newId, newReference } from './ids.js';
import { DomainError } from './errors.js';
import { Queue } from './waitlistQueue.js';

// Creates storage for events and bookings.
export function createStore() {
  return {
    events: new Map(),
    bookingsByReference: new Map()
  };
}

// Creates a new event.
export function createEvent(store, { name }) {
  if (!name || typeof name !== 'string') {
    throw new DomainError('Event name is required.', 'VALIDATION');
  }

  const event = {
    id: newId(),
    name,
    tiers: new Map()
  };

  store.events.set(event.id, event);

  return event;
}

// Adds a ticket tier to an event.
export function addTier(store, eventId, { name, priceKobo, capacity }) {
  const event = store.events.get(eventId);

  if (!event) {
    throw new DomainError('Event not found.', 'NOT_FOUND');
  }

  if (!name || typeof name !== 'string') {
    throw new DomainError('Tier name is required.', 'VALIDATION');
  }

  if (!Number.isSafeInteger(priceKobo) || priceKobo < 0) {
    throw new DomainError(
      'Ticket price must be a non-negative whole number of kobo.',
      'VALIDATION'
    );
  }

  if (!Number.isSafeInteger(capacity) || capacity < 1) {
    throw new DomainError(
      'Capacity must be a positive whole number.',
      'VALIDATION'
    );
  }

  const tier = {
    id: newId(),
    name,
    priceKobo,
    capacity,
    sold: 0,
    waitlist: new Queue()
  };

  event.tiers.set(tier.id, tier);

  return tier;
}

// Books tickets if enough seats are available.
export function bookTickets(store, eventId, tierId, attendeeName, quantity) {
  const event = store.events.get(eventId);

  if (!event) {
    throw new DomainError('Event not found.', 'NOT_FOUND');
  }

  const tier = event.tiers.get(tierId);

  if (!tier) {
    throw new DomainError('Ticket tier not found.', 'NOT_FOUND');
  }

  if (!attendeeName || typeof attendeeName !== 'string') {
    throw new DomainError('Attendee name is required.', 'VALIDATION');
  }

  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10) {
    throw new DomainError(
      'You can book between 1 and 10 tickets.',
      'VALIDATION'
    );
  }

  const available = tier.capacity - tier.sold;

  // Do not change inventory if the booking cannot be fulfilled.
  if (available < quantity) {
    throw new DomainError('Not enough tickets available.', 'SOLD_OUT');
  }

  const totalPriceKobo = tier.priceKobo * quantity;

  if (!Number.isSafeInteger(totalPriceKobo)) {
    throw new DomainError('Total ticket price is too large.', 'VALIDATION');
  }

  let reference = newReference();

  while (store.bookingsByReference.has(reference)) {
    reference = newReference();
  }

  const booking = {
    id: newId(),
    reference,
    eventId,
    tierId,
    attendeeName,
    quantity,
    totalPriceKobo,
    status: 'CONFIRMED'
  };

  tier.sold += quantity;
  store.bookingsByReference.set(booking.reference, booking);

  return booking;
}

// Cancels a booking and releases its seats.
export function cancelBooking(store, reference) {
  const booking = store.bookingsByReference.get(reference);

  if (!booking) {
    throw new DomainError('Booking not found.', 'NOT_FOUND');
  }

  if (booking.status === 'CANCELLED') {
    throw new DomainError(
      'This booking has already been cancelled.',
      'ALREADY_CANCELLED'
    );
  }

  const event = store.events.get(booking.eventId);
  const tier = event?.tiers.get(booking.tierId);

  if (!tier) {
    throw new DomainError('Ticket tier not found.', 'NOT_FOUND');
  }

  booking.status = 'CANCELLED';
  tier.sold -= booking.quantity;

  // Show the next person without removing them from the queue.
  const nextWaitlistEntry = tier.waitlist.peek();

  return {
    booking,
    nextWaitlistEntry
  };
}

// Finds a booking by its reference code.
export function findBookingByReference(store, reference) {
  const booking = store.bookingsByReference.get(reference);

  if (!booking) {
    throw new DomainError('Booking not found.', 'NOT_FOUND');
  }

  return booking;
}

// Adds an attendee to the FIFO waitlist.
export function joinWaitlist(store, eventId, tierId, attendeeName) {
  const event = store.events.get(eventId);

  if (!event) {
    throw new DomainError('Event not found.', 'NOT_FOUND');
  }

  const tier = event.tiers.get(tierId);

  if (!tier) {
    throw new DomainError('Ticket tier not found.', 'NOT_FOUND');
  }

  if (!attendeeName || typeof attendeeName !== 'string') {
    throw new DomainError('Attendee name is required.', 'VALIDATION');
  }

  const entry = {
    id: newId(),
    attendeeName,
    joinedAt: new Date().toISOString()
  };

  tier.waitlist.enqueue(entry);

  return entry;
}
