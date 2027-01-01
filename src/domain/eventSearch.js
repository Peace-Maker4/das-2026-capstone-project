
import { mergeSort } from './sorting.js';
import { DomainError } from './errors.js';

// Creates a summary of an event and its ticket tiers.
export function summarizeEvent(event, tiers) {
  return {
    id: event.id,
    title: event.title,
    city: event.city,
    venue: event.venue,
    startsAt: event.startsAt,
    status: event.status,
    tierCount: tiers.length,
    minPriceKobo: tiers.length
      ? Math.min(...tiers.map((tier) => tier.priceKobo))
      : null,
    seatsLeft: tiers.reduce(
      (total, tier) => total + (tier.capacity - tier.sold),
      0
    ),
  };
}

function parseDate(value, field, { endOfDay = false } = {}) {
  const time = new Date(value).getTime();

  if (Number.isNaN(time)) {
    throw new DomainError(`${field} must be a valid date.`, 'VALIDATION');
  }

  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(String(value));

  return endOfDay && isDateOnly
    ? time + 24 * 60 * 60 * 1000 - 1
    : time;
}

export function filterEvents(
  summaries,
  { q, city, from, to, maxPriceKobo, onlyAvailable } = {}
) {
  if (!Array.isArray(summaries)) {
    throw new DomainError('Events must be an array.', 'VALIDATION');
  }

  const text = q?.trim().toLowerCase();
  const wantedCity = city?.trim().toLowerCase();

  const fromTime = from ? parseDate(from, 'from') : undefined;
  const toTime = to ? parseDate(to, 'to', { endOfDay: true }) : undefined;

  if (
    maxPriceKobo !== undefined &&
    (!Number.isSafeInteger(maxPriceKobo) || maxPriceKobo < 0)
  ) {
    throw new DomainError(
      'maxPriceKobo must be a non-negative whole number of kobo.',
      'VALIDATION'
    );
  }

  return summaries.filter((event) => {
    if (
      text &&
      !`${event.title} ${event.venue ?? ''}`.toLowerCase().includes(text)
    ) {
      return false;
    }

    if (wantedCity && event.city.toLowerCase() !== wantedCity) {
      return false;
    }

    const startsAt = new Date(event.startsAt).getTime();

    if (fromTime !== undefined && startsAt < fromTime) return false;
    if (toTime !== undefined && startsAt > toTime) return false;

    if (
      maxPriceKobo !== undefined &&
      (event.minPriceKobo === null ||
        event.minPriceKobo === undefined ||
        event.minPriceKobo > maxPriceKobo)
    ) {
      return false;
    }

    if (onlyAvailable && event.seatsLeft <= 0) return false;

    return true;
  });
}

const compareText = (a, b) =>
  a < b ? -1 : a > b ? 1 : 0;

// Tie-breaker for consistent ordering.
const byTitleThenId = (a, b) =>
  compareText(a.title.toLowerCase(), b.title.toLowerCase()) ||
  compareText(a.id, b.id);

const SORTERS = {
  date: (a, b) =>
    compareText(a.startsAt, b.startsAt) || byTitleThenId(a, b),

  price: (a, b) => {
    const priceA = a.minPriceKobo ?? Infinity;
    const priceB = b.minPriceKobo ?? Infinity;

    return (
      compareText(priceA, priceB) || byTitleThenId(a, b)
    );
  },

  availability: (a, b) =>
    b.seatsLeft - a.seatsLeft || byTitleThenId(a, b),
};

export const SORT_OPTIONS = Object.keys(SORTERS);

export function sortEvents(summaries, sortBy = 'date') {
  if (!Array.isArray(summaries)) {
    throw new DomainError('Events must be an array.', 'VALIDATION');
  }

  if (!Object.hasOwn(SORTERS, sortBy)) {
    throw new DomainError(
      `Sort must be one of: ${SORT_OPTIONS.join(', ')}`,
      'VALIDATION'
    );
  }

  return mergeSort(summaries, SORTERS[sortBy]);
}

export function searchEvents(summaries, criteria = {}, sortBy = 'date') {
  return sortEvents(filterEvents(summaries, criteria), sortBy);
}
