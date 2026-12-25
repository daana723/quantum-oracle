// Quantum entropy pool: random bytes from the ANU QRNG (quantum vacuum
// fluctuations), fetched in the background and stored on the device so they
// survive reloads and work offline. A draw never waits for the network: when the
// pool is empty it uses the browser's cryptographic RNG and reports "local".

import { supabase } from "@/integrations/supabase/client";

export type EntropySource = "quantum" | "local";

const STORAGE_KEY = "qv-entropy-v1";
const POOL_TARGET = 512; // bytes fetched per refill
const REFILL_THRESHOLD = 64; // refill when fewer bytes than this remain
const REFILL_TIMEOUT_MS = 10_000;
const RETRY_AFTER_MS = 5 * 60_000; // wait this long after a failed refill

let memoryPool: number[] = []; // used only when storage is unavailable
let refilling: Promise<void> | null = null;
let retryAt = 0;
let lastSource: EntropySource = "local";

const isByte = (b: unknown): b is number =>
  typeof b === "number" && Number.isInteger(b) && b >= 0 && b <= 255;

// Storage is read on every use so two open tabs do not spend the same bytes.
function readPool(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return memoryPool;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isByte) : [];
  } catch {
    return memoryPool;
  }
}

function writePool(pool: number[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pool));
    memoryPool = [];
  } catch {
    memoryPool = pool;
    // Drop the older stored copy, or its spent bytes would be used again.
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* storage blocked */ }
  }
}

/** Entropy source used for the most recently consumed random value. */
export function getLastEntropySource(): EntropySource {
  return lastSource;
}

async function fetchQuantumBytes(): Promise<number[]> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Entropy request timed out")), REFILL_TIMEOUT_MS);
  });
  try {
    const { data, error } = await Promise.race([
      supabase.functions.invoke("quantum-entropy", { body: { length: POOL_TARGET } }),
      timeout,
    ]);
    const bytes = (data as { data?: unknown } | null)?.data;
    return !error && Array.isArray(bytes) ? bytes.filter(isByte) : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/** Top up the stored pool in the background. Safe to call repeatedly. */
export function primeEntropyPool(): void {
  if (refilling || Date.now() < retryAt || readPool().length >= REFILL_THRESHOLD) return;

  refilling = fetchQuantumBytes()
    .then((bytes) => {
      if (bytes.length > 0) writePool(readPool().concat(bytes));
      else retryAt = Date.now() + RETRY_AFTER_MS;
    })
    .finally(() => {
      refilling = null;
    });
}

function localBytes(count: number): number[] {
  const buf = new Uint8Array(count);
  crypto.getRandomValues(buf);
  return Array.from(buf);
}

/** Take `count` bytes, preferring stored quantum entropy. Never waits for the network. */
export async function takeBytes(count: number): Promise<{ bytes: number[]; source: EntropySource }> {
  const pool = readPool();
  const enough = pool.length >= count;
  const bytes = enough ? pool.slice(0, count) : localBytes(count);
  if (enough) writePool(pool.slice(count));

  lastSource = enough ? "quantum" : "local";
  primeEntropyPool();
  return { bytes, source: lastSource };
}

/**
 * Unbiased integer in [0, max) using rejection sampling over the byte pool.
 * Falls back to local entropy transparently.
 */
export async function randomInt(max: number): Promise<number> {
  if (max <= 1) return 0;

  // Number of bytes needed to cover `max`.
  const byteCount = Math.ceil(Math.log2(max) / 8) || 1;
  const range = Math.pow(256, byteCount);
  const limit = range - (range % max); // largest unbiased multiple of max

  for (let attempt = 0; attempt < 16; attempt++) {
    const { bytes } = await takeBytes(byteCount);
    let value = 0;
    for (const b of bytes) value = value * 256 + b;
    if (value < limit) return value % max;
  }

  // Extremely unlikely — accept a negligibly biased value rather than loop forever.
  const { bytes } = await takeBytes(byteCount);
  let value = 0;
  for (const b of bytes) value = value * 256 + b;
  return value % max;
}

/** Unbiased float in [0, 1). */
export async function randomFloat(): Promise<number> {
  const n = await randomInt(0x1000000); // 24 bits of precision
  return n / 0x1000000;
}

/** True once quantum bytes are buffered and ready for the next draw. */
export function isQuantumPoolReady(): boolean {
  return readPool().length > 0;
}
