import type { ContextInterface } from "@sebastianahlman/ctx";

export type Random = {
  id(): string;
  token(bytes?: number): string;
};

export type IRandom = ContextInterface<"random", Random>;

export type CreateRandomOptions = {
  /** When set, output is deterministic for the same seed + call sequence. */
  seed?: string;
};

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Mulberry32 — small, fast, good enough for tests / seeded fixtures. */
function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function fillBytes(next: () => number, target: Uint8Array): void {
  for (let i = 0; i < target.length; i++) {
    target[i] = Math.floor(next() * 256);
  }
}

function bytesToUuid(bytes: Uint8Array): string {
  const b = bytes.slice(0, 16);
  const version = b.at(6) ?? 0;
  const variant = b.at(8) ?? 0;
  b[6] = (version & 0x0f) | 0x40;
  b[8] = (variant & 0x3f) | 0x80;
  const hex = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function base64UrlEncode(data: Uint8Array): string {
  let binary = "";
  for (const byte of data) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function createSeededRandom(seed: string): Random {
  const next = mulberry32(hashSeed(seed));

  return {
    id() {
      const bytes = new Uint8Array(16);
      fillBytes(next, bytes);
      return bytesToUuid(bytes);
    },
    token(bytes = 32) {
      const buffer = new Uint8Array(bytes);
      fillBytes(next, buffer);
      return base64UrlEncode(buffer);
    },
  };
}

function createCryptoRandom(): Random {
  return {
    id() {
      return crypto.randomUUID();
    },
    token(bytes = 32) {
      const buffer = new Uint8Array(bytes);
      crypto.getRandomValues(buffer);
      return base64UrlEncode(buffer);
    },
  };
}

export function createRandom(options: CreateRandomOptions = {}): Random {
  if (options.seed !== undefined) {
    return createSeededRandom(options.seed);
  }
  return createCryptoRandom();
}
