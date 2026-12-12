/**
 * Progressive list slicing utilities for smooth rendering of large lists
 * (up to 10,000+ participants) while preserving search, filter, and sorting
 * over the full dataset.
 */

export const DEFAULT_PARTICIPANT_BATCH_SIZE = 50;
export const MAX_PARTICIPANT_ITEMS = 10_000;

export interface ProgressiveListSlice<T> {
  visibleItems: T[];
  totalCount: number;
  visibleCount: number;
  remainingCount: number;
  hasMore: boolean;
  nextBatchSize: number;
  nextVisibleCount: number;
}

export function sliceProgressiveList<T>(
  items: readonly T[],
  requestedVisibleCount: number,
  batchSize: number = DEFAULT_PARTICIPANT_BATCH_SIZE
): ProgressiveListSlice<T> {
  const totalCount = items.length;
  const safeBatch = Math.max(1, Math.floor(batchSize));
  const safeRequested = Math.max(safeBatch, Math.floor(requestedVisibleCount));
  const visibleCount = Math.min(totalCount, safeRequested);
  const remainingCount = Math.max(0, totalCount - visibleCount);
  const hasMore = remainingCount > 0;
  const nextBatchSize = Math.min(remainingCount, safeBatch);
  const nextVisibleCount = visibleCount + nextBatchSize;

  return {
    visibleItems: items.slice(0, visibleCount),
    totalCount,
    visibleCount,
    remainingCount,
    hasMore,
    nextBatchSize,
    nextVisibleCount,
  };
}

/**
 * Formats an array of ticket numbers into compact human-readable ranges
 * (e.g. [1, 2, 3, 7, 8] -> "#1–#3, #7–#8") for expandable participant details.
 */
export function formatTicketRanges(tickets: readonly number[], maxRanges = 8): {
  ranges: string[];
  overflowCount: number;
} {
  if (tickets.length === 0) {
    return { ranges: [], overflowCount: 0 };
  }

  const sorted = [...tickets].sort((a, b) => a - b);
  const allRanges: string[] = [];

  let start = sorted[0];
  let end = sorted[0];

  for (let i = 1; i < sorted.length; i += 1) {
    const current = sorted[i];
    if (current === end + 1) {
      end = current;
    } else {
      allRanges.push(start === end ? `#${start}` : `#${start}–#${end}`);
      start = current;
      end = current;
    }
  }
  allRanges.push(start === end ? `#${start}` : `#${start}–#${end}`);

  if (allRanges.length <= maxRanges) {
    return { ranges: allRanges, overflowCount: 0 };
  }

  return {
    ranges: allRanges.slice(0, maxRanges),
    overflowCount: allRanges.length - maxRanges,
  };
}
