// Run with: npm run demo
// A guided tour of the Build 1 domain logic in the terminal.


import {
  createStore,
  createEvent,
  addTier,
  bookTickets,
  cancelBooking,
  findBookingByReference,
  joinWaitlist
} from '../src/domain/inventory.js';

import { DomainError } from '../src/domain/errors.js';

// Create the store.
const store = createStore();

// Create the event.
const event = createEvent(store, {
  name: 'Kaduna Tech & Innovation Summit 2026'
});

console.log('\n========================================');
console.log('       EVENT TICKETING SYSTEM');
console.log('========================================');
console.log(`Event: ${event.name}`);
console.log('Location: Royal Hotel, Kaduna');
console.log('Date: December 12, 2026');

// Add a Regular ticket tier.
// ₦5,000 is stored as 500,000 kobo.
const regularTier = addTier(store, event.id, {
  name: 'Regular',
  priceKobo: 500000,
  capacity: 3
});

console.log('\n--- TICKET TIER ---');
console.log(`Name: ${regularTier.name}`);
console.log('Price: ₦5,000');
console.log(`Capacity: ${regularTier.capacity}`);

// Ada books 2 tickets.
console.log('\n--- BOOKING 1 ---');

const adaBooking = bookTickets(
  store,
  event.id,
  regularTier.id,
  'Ada',
  2
);

console.log(`${adaBooking.attendeeName} booked ${adaBooking.quantity} tickets.`);
console.log(`Reference: ${adaBooking.reference}`);
console.log(`Total: ₦${(adaBooking.totalPriceKobo / 100).toLocaleString('en-NG')}`);
console.log(`Seats remaining: ${regularTier.capacity - regularTier.sold}`);

// Bayo requests 2 tickets when only 1 remains.
console.log('\n--- BOOKING 2 ---');

try {
  bookTickets(store, event.id, regularTier.id, 'Bayo', 2);
} catch (error) {
  if (error instanceof DomainError) {
    console.log(`Booking refused: ${error.message}`);
    console.log(`Error code: ${error.code}`);
  } else {
    throw error;
  }
}

// Chika books the final ticket.
console.log('\n--- BOOKING 3 ---');

const chikaBooking = bookTickets(
  store,
  event.id,
  regularTier.id,
  'Chika',
  1
);

console.log(`${chikaBooking.attendeeName} booked the final ticket.`);
console.log(`Seats remaining: ${regularTier.capacity - regularTier.sold}`);

// Bayo and Esther join the waitlist.
console.log('\n--- WAITLIST ---');

joinWaitlist(store, event.id, regularTier.id, 'Bayo');
joinWaitlist(store, event.id, regularTier.id, 'Esther');

console.log('Bayo joined the waitlist.');
console.log('Esther joined the waitlist.');

// Find Ada's booking by reference.
console.log('\n--- BOOKING LOOKUP ---');

const foundBooking = findBookingByReference(
  store,
  adaBooking.reference
);

console.log('Booking found successfully.');
console.log(`Attendee: ${foundBooking.attendeeName}`);
console.log(`Reference: ${foundBooking.reference}`);

// Cancel Ada's booking.
console.log('\n--- CANCELLATION ---');

const cancellation = cancelBooking(store, adaBooking.reference);

console.log(`${cancellation.booking.attendeeName}'s booking was cancelled.`);
console.log(`${cancellation.booking.quantity} seats have been released.`);

// Identify the next person without removing them from the queue.
console.log('\n--- NEXT PERSON IN WAITLIST ---');

if (cancellation.nextWaitlistEntry) {
  console.log(
    `Next person in line: ${cancellation.nextWaitlistEntry.attendeeName}`
  );
} else {
  console.log('Nobody is waiting in the queue.');
}

console.log('\n========================================');
console.log('             DEMO COMPLETED');
console.log('========================================\n');
