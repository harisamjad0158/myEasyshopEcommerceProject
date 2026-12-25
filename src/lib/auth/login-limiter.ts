/**
 * Slows down password guessing. Failures are counted in memory, so every
 * server instance keeps its own count; a restart clears it.
 */
const WINDOW_MS = 15 * 60_000;
const MAX_KEYS = 10_000;
export const MAX_FAILURES_PER_ACCOUNT = 10;
export const MAX_FAILURES_PER_ADDRESS = 100;

type Entry = { count: number; resetAt: number };
const failures = new Map<string, Entry>();

const active = (key: string, now: number) => {
  const entry = failures.get(key);
  if (entry && entry.resetAt <= now) {
    failures.delete(key);
    return undefined;
  }
  return entry;
};

/** The address added by the closest proxy; earlier ones can be made up. */
export const clientAddress = (headers: Headers) =>
  headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown';

const keys = (address: string, email: string) =>
  [
    [`${address}|${email.toLowerCase()}`, MAX_FAILURES_PER_ACCOUNT],
    [address, MAX_FAILURES_PER_ADDRESS],
  ] as const;

/** Seconds to wait before the next attempt; 0 when it is allowed. */
export function loginRetryAfter(address: string, email: string, now = Date.now()): number {
  return Math.max(
    0,
    ...keys(address, email).map(([key, limit]) => {
      const entry = active(key, now);
      return entry && entry.count >= limit ? Math.ceil((entry.resetAt - now) / 1000) : 0;
    }),
  );
}

export function recordLoginFailure(address: string, email: string, now = Date.now()) {
  for (const [key] of keys(address, email)) {
    const entry = active(key, now);
    if (entry) {
      entry.count += 1;
      continue;
    }
    // Bounded memory: the oldest entry makes room for the new one.
    if (failures.size >= MAX_KEYS) failures.delete(failures.keys().next().value!);
    failures.set(key, { count: 1, resetAt: now + WINDOW_MS });
  }
}

/** A correct password clears the count of that account only. */
export function clearLoginFailures(address: string, email: string) {
  failures.delete(keys(address, email)[0][0]);
}
