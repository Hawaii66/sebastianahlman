function HashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function Mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function CreateRandom(seed: string | undefined): () => number {
  if (seed === undefined) {
    return Math.random;
  }
  return Mulberry32(HashSeed(seed));
}

export function PickIndex(random: () => number, length: number): number {
  if (length <= 0) {
    throw new Error("PickIndex requires a positive length");
  }
  return Math.min(length - 1, Math.floor(random() * length));
}
