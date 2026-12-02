/**
 * Global Real-time Heart Counter Service
 *
 * Uses CountAPI (countapi.mileshilliard.com) which supports browser CORS
 * (`Access-Control-Allow-Origin: *`) and bypasses edge caching (`cf-cache-status: BYPASS`),
 * paired with serialized optimistic tracking so rapid multi-taps never race backwards.
 */

const COUNTER_BASE_URL = 'https://countapi.mileshilliard.com/api/v1';
const COUNTER_KEY = 'cu_gradepulse_hearts';
const CACHE_KEY = 'cu_gradepulse_cached_global_hearts';

let highestConfirmedCount = 0;
let pendingIncrements = 0;
let hitQueue: Promise<number> = Promise.resolve(0);

function readCachedCount(): number {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeCachedCount(value: number): void {
  if (!Number.isFinite(value) || value <= 0) return;
  highestConfirmedCount = Math.max(highestConfirmedCount, value);
  try {
    localStorage.setItem(CACHE_KEY, Math.round(highestConfirmedCount).toString());
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function parseApiValue(data: unknown): number | null {
  if (!data || typeof data !== 'object') return null;
  const raw = (data as { value?: unknown }).value;
  const num = typeof raw === 'number' ? raw : typeof raw === 'string' ? parseInt(raw, 10) : NaN;
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export async function getGlobalHearts(): Promise<number> {
  const cached = readCachedCount();
  if (cached > highestConfirmedCount) {
    highestConfirmedCount = cached;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(`${COUNTER_BASE_URL}/get/${COUNTER_KEY}`, {
      signal: controller.signal,
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      const val = parseApiValue(data);
      if (val !== null) {
        writeCachedCount(val);
        return Math.max(val, highestConfirmedCount) + pendingIncrements;
      }
    }
  } catch {
    // Offline or transient timeout — fall through to cache
  }

  return highestConfirmedCount + pendingIncrements;
}

export function incrementGlobalHearts(): Promise<number> {
  pendingIncrements += 1;

  // Serialize /hit requests so concurrent taps resolve in order without out-of-order stale overwrites
  const runHit = async (): Promise<number> => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const res = await fetch(`${COUNTER_BASE_URL}/hit/${COUNTER_KEY}`, {
        signal: controller.signal,
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        const val = parseApiValue(data);
        if (val !== null) {
          writeCachedCount(val);
        }
      }
    } catch {
      // Offline fallback below
      const fallbackNext = Math.max(highestConfirmedCount, readCachedCount()) + 1;
      writeCachedCount(fallbackNext);
    } finally {
      pendingIncrements = Math.max(0, pendingIncrements - 1);
    }

    return highestConfirmedCount + pendingIncrements;
  };

  hitQueue = hitQueue.then(runHit, runHit);
  return hitQueue;
}
