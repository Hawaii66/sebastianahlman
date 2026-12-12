/**
 * Weighted draw (parts per 10_000):
 * Grass 49.99%, GrassIsland 22.5%, Desert 22.5%, Mountain 4%, Magma 1%, Aurora 0.01%.
 */
export const TypeWeights: { key: string; weight: number }[] = [
  { key: "Grass", weight: 4999 },
  { key: "GrassIsland", weight: 2250 },
  { key: "Desert", weight: 2250 },
  { key: "Mountain", weight: 400 },
  { key: "Magma", weight: 100 },
  { key: "Aurora", weight: 1 },
];

export function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Terrain preset key fixed for a seed (same weights as live land pages). */
export function typeForSeed(seed: string): string {
  const total = TypeWeights.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = mulberry32(hashSeed(`${seed}:type`))() * total;
  for (const entry of TypeWeights) {
    roll -= entry.weight;
    if (roll < 0) {
      return entry.key;
    }
  }
  return TypeWeights[0]?.key ?? "Grass";
}
