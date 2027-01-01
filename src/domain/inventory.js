
import { newId, newReference } from './ids.js';
import { DomainError } from './errors.js';
import { Queue } from './waitlistQueue.js';

export function createStore() {
  return {
    events: new Map(),
    bookingsByReference: new Map()
  };
}

export function createEvent(store, details = {}) {
  const title = details.title ?? details.name;
  const { city, venue = '', startsAt, organizerId = null } = details;

  if (typeof title !== 'string' || !title.trim()) {
    throw new DomainError('Event title is required.', 'VALIDATION');
  }

  if (typeof city !== 'string' || !city.trim()) {
    throw new DomainError('Event city is required.', 'VALIDATION');
  }

  if (
    startsAt !== undefined &&
    (typeof startsAt !== 'string' || Number.isNaN(Date.parse(startsAt)))
  ) {
    throw new DomainError('A valid event date is required.', 'VALIDATION');
  }

  const event = {
    id: newId(),
    title: title.trim(),
    name: title.trim(),
    city: city.trim(),
    venue,
    startsAt,
    organizerId,
    status: 'draft',
    tiers: new Map()
  };

  store.events.set(event.id, event);
  return event;
}

export function addTier(store, eventId, { name, priceKobo, capacity }) {
  const event = store.events.get(eventId);

  if (!event) {
    throw new DomainError('Event not found.', 'NOT_FOUND');
  }

  if (typeof name !== 'string' || !name.trim()) {
    throw new DomainError('Tier name is required.', 'VALIDATION');
  }

  if (!Number.isSafeInteger(priceKobo) || priceKobo < 0) {
    throw new DomainError('Price must be a non-negative whole number of kobo.', 'VALIDATION');
  }

  if (!Number.isSafeInteger(capacity) || capacity < 1) {
    throw new DomainError('Capacity must be a positive whole number.', 'VALIDATION');
  }

  const tier = {
    id: newId(),
    name: name.trim(),
    priceKobo,
    capacity,
    sold: 0,
    waitlist: new Queue()
  };

  event.tiers.set(tier.id, tier);
  return tier;
}

export function publishEvent(store, eventId) {
  const event = store.events.get(eventId);

  if (!event) {
    throw new DomainError('Event not found.', 'NOT_FOUND');
  }

  if (event.tiers.size === 0) {
    throw new DomainError('An event needs at least one ticket tier before publishing.', 'INVALID_STATE');
  }

  event.status = 'published';
  return event;
}

export function unpublishEvent(store, eventId) {
  const event = store.events.get(eventId);

  if (!event) {
    throw new DomainError('Event not found.', 'NOT_FOUND');
  }

  event.status = 'draft';
  return event;
}

export function seatsLeft(tier) {
  return tier.capacity - tier.sold;
}

export function listEventSummaries(store, { publishedOnly = true } = {}) {
  const events = [...store.events.values()];

  return events
    .filter((event) => !publishedOnly || event.status === 'published')
    .map((event) => {
      const tiers = [...event.tiers.values()];

      const minPriceKobo = tiers.length
        ? Math.min(...tiers.map((tier) => tier.priceKobo))
        : null;

      const availableSeats = tiers.reduce(
        (total, tier) => total + seatsLeft(tier),
        0
      );

      return {
        id: event.id,
        title: event.title,
        city: event.city,
        venue: event.venue,
        startsAt: event.startsAt,
        status: event.status,
        minPriceKobo,
        seatsLeft: availableSeats
      };
    });
}

// Supports both the Build 1 and Build 2 booking call formats.
export function bookTickets(store, ...args) {
  let event;
  let tier;
  let userId;
  let quantity;

  if (args.length === 4) {
    const [eventId, tierId, attendeeName, requestedQuantity] = args;
    event = store.events.get(eventId);

    if (!event) {
      throw new DomainError('Event not found.', 'NOT_FOUND');
    }

    tier = event.tiers.get(tierId);
    userId = attendeeName;
    quantity = requestedQuantity;
  } else if (args.length === 3) {
    const [tierId, attendeeName, requestedQuantity] = args;

    for (const candidate of store.events.values()) {
      const found = candidate.tiers.get(tierId);
      if (found) {
        event = candidate;
        tier = found;
        break;
      }
    }

    userId = attendeeName;
    quantity = requestedQuantity;
  } else {
    throw new DomainError('Invalid booking arguments.', 'VALIDATION');
  }

  if (!tier) {
    throw new DomainError('Ticket tier not found.', 'NOT_FOUND');
  }

  if (typeof userId !== 'string' || !userId.trim()) {
    throw new DomainError('Attendee is required.', 'VALIDATION');
  }

  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10) {
    throw new DomainError('You can book between 1 and 10 tickets.', 'VALIDATION');
  }

  if (seatsLeft(tier) < quantity) {
    throw new DomainError('Not enough tickets available.', 'SOLD_OUT');
  }

  const amountKobo = tier.priceKobo * quantity;

  if (!Number.isSafeInteger(amountKobo)) {
    throw new DomainError('Booking amount is too large.', 'VALIDATION');
  }

  let reference = newReference();

  while (store.bookingsByReference.has(reference)) {
    reference = newReference();
  }

  const booking = {
    id: newId(),
    reference,
    eventId: event.id,
    tierId: tier.id,
    userId,
    attendeeName: userId,
    quantity,
    amountKobo,
    totalPriceKobo: amountKobo,
    status: 'pending'
  };

  tier.sold += quantity;
  store.bookingsByReference.set(reference, booking);

  return booking;
}

export function findBookingByReference(store, reference) {
  return store.bookingsByReference.get(reference);
}

export function cancelBooking(store, reference) {
  const booking = findBookingByReference(store, reference);

  if (!booking) {
    throw new DomainError('Booking not found.', 'NOT_FOUND');
  }

  if (booking.status !== 'pending' && booking.status !== 'CONFIRMED') {
    throw new DomainError('Booking cannot be cancelled.', 'INVALID_STATE');
  }

  const event = store.events.get(booking.eventId);
  const tier = event?.tiers.get(booking.tierId);

  if (!tier) {
    throw new DomainError('Ticket tier not found.', 'NOT_FOUND');
  }

  booking.status = 'cancelled';
  tier.sold -= booking.quantity;

  return {
    booking,
    nextWaitlistEntry: tier.waitlist.peek()
  };
}

export function joinWaitlist(store, ...args) {
  let tier;
  let userId;
  let quantity;

  if (args.length === 4) {
    const [eventId, tierId, attendeeName, requestedQuantity] = args;
    const event = store.events.get(eventId);

    if (!event) {
      throw new DomainError('Event not found.', 'NOT_FOUND');
    }

    tier = event.tiers.get(tierId);
    userId = attendeeName;
    quantity = requestedQuantity;
  } else if (args.length === 3) {
    const [tierId, attendeeName, requestedQuantity] = args;

    for (const event of store.events.values()) {
      const found = event.tiers.get(tierId);
      if (found) {
        tier = found;
        break;
      }
    }

    userId = attendeeName;
    quantity = requestedQuantity;
  } else {
    throw new DomainError('Invalid waitlist arguments.', 'VALIDATION');
  }

  if (!tier) {
    throw new DomainError('Ticket tier not found.', 'NOT_FOUND');
  }

  if (typeof userId !== 'string' || !userId.trim()) {
    throw new DomainError('Attendee is required.', 'VALIDATION');
  }

  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10) {
    throw new DomainError('Invalid waitlist quantity.', 'VALIDATION');
  }

  if (seatsLeft(tier) >= quantity) {
    throw new DomainError('Tickets are still available.', 'NOT_SOLD_OUT');
  }

  const entry = {
    id: newId(),
    userId,
    attendeeName: userId,
    quantity,
    joinedAt: new Date().toISOString()
  };

  const position = tier.waitlist.enqueue(entry);
  return { position };
}

export function offerNextOnWaitlist(store, tierId) {
  let tier;

  for (const event of store.events.values()) {
    const found = event.tiers.get(tierId);
    if (found) {
      tier = found;
      break;
    }
  }

  if (!tier) {
    throw new DomainError('Ticket tier not found.', 'NOT_FOUND');
  }

  const next = tier.waitlist.peek();

  if (!next || seatsLeft(tier) < next.quantity) {
    return undefined;
  }

  return tier.waitlist.dequeue();
}
