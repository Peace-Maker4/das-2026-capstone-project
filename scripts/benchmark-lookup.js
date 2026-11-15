// Run with: npm run benchmark
// Why do we keep bookings in a Map keyed by reference code?
// Finding one booking in an array is O(n). In a Map it is O(1).


import { performance } from 'node:perf_hooks';

// 1. Set the benchmark sizes.
const BOOKINGS = 100000;
const LOOKUPS = 500;

// 2. Create an Array and a Map.
const bookingsArray = [];
const bookingsMap = new Map();

// 3. Generate booking records.
for (let i = 1; i <= BOOKINGS; i++) {
  const booking = {
    reference: `TICKET-${i}`,
    attendeeName: `Attendee ${i}`,
    quantity: 1
  };

  bookingsArray.push(booking);
  bookingsMap.set(booking.reference, booking);
}

// 4. Select the last booking.
const targetReference = `TICKET-${BOOKINGS}`;

// 5. Test that both methods find the booking.
const arrayResult = bookingsArray.find(
  booking => booking.reference === targetReference
);

const mapResult = bookingsMap.get(targetReference);

if (!arrayResult || !mapResult) {
  throw new Error('Booking lookup failed.');
}

// 6. Measure Array.find().
const arrayStart = performance.now();

for (let i = 0; i < LOOKUPS; i++) {
  bookingsArray.find(
    booking => booking.reference === targetReference
  );
}

const arrayEnd = performance.now();
const arrayTime = arrayEnd - arrayStart;

// 7. Measure Map.get().
const mapStart = performance.now();

for (let i = 0; i < LOOKUPS; i++) {
  bookingsMap.get(targetReference);
}

const mapEnd = performance.now();
const mapTime = mapEnd - mapStart;

// 8. Display results.
console.log('\n========================================');
console.log('       BOOKING LOOKUP BENCHMARK');
console.log('========================================');

console.log(`Total bookings: ${BOOKINGS}`);
console.log(`Lookup attempts: ${LOOKUPS}`);
console.log(`Target reference: ${targetReference}`);

console.log('\n--- PERFORMANCE RESULTS ---');

console.log(`Array.find(): ${arrayTime.toFixed(3)} ms`);
console.log(`Map.get(): ${mapTime.toFixed(3)} ms`);

if (mapTime > 0) {
  console.log(
    `Map.get() was approximately ${(arrayTime / mapTime).toFixed(2)} times faster.`
  );
}

console.log('\n--- BIG O EXPLANATION ---');
console.log('Array.find(): O(n)');
console.log('Map.get(): O(1) average');

console.log('\n========================================');
console.log('          BENCHMARK COMPLETED');
console.log('========================================\n');
