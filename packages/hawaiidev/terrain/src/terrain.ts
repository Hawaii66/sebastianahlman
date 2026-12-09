import { CreateCell } from "./cell";
import { VaryColor } from "./color";
import { CreateIslandMask, CreateNoise } from "./noise";
import type {
  Biome,
  Cell,
  ColorBand,
  Position,
  SampleNoise,
  Terrain,
  TerrainOptions,
} from "./types";

const BiomeSpread = 0.28;
const WaterShore = 0.12;

export function IsInside(terrain: Terrain, position: Position): boolean {
  return (
    position.x >= 0 &&
    position.x < terrain.size.width &&
    position.y >= 0 &&
    position.y < terrain.size.height
  );
}

export function IndexToPosition(terrain: Terrain, index: number): Position {
  const x = index % terrain.size.width;
  const y = Math.floor(index / terrain.size.width);
  return { x, y };
}

export function PositionToIndex(terrain: Terrain, position: Position): number {
  return position.y * terrain.size.width + position.x;
}

export function GenerateTerrain(options: TerrainOptions): Terrain {
  const elevation = CreateNoise(options.seed, options.noise);
  const temperature = CreateNoise(
    `${options.seed}:temperature`,
    options.biomeNoise,
  );
  const moisture = CreateNoise(`${options.seed}:moisture`, options.biomeNoise);
  const water = CreateNoise(`${options.seed}:water`, options.water.noise);
  const island = CreateIslandMask(options.seed, options.size, options.island);
  const cells = CreateCells(
    elevation,
    temperature,
    moisture,
    water,
    island,
    options,
  );

  const terrain: Terrain = {
    size: options.size,
    cells: cells,
  };

  return terrain;
}

function CreateCells(
  elevation: SampleNoise,
  temperature: SampleNoise,
  moisture: SampleNoise,
  water: SampleNoise,
  island: SampleNoise,
  options: TerrainOptions,
): Cell[] {
  const shore = WaterShoreline(water, options);
  const cells: Cell[] = [];
  for (let y = 0; y < options.size.height; y++) {
    for (let x = 0; x < options.size.width; x++) {
      const position: Position = { x, y };
      const weights = BiomeWeights(
        temperature(position),
        moisture(position),
        options.biomes,
      );
      const blended = BlendHeight(options.biomes, weights, elevation(position));
      const shaped =
        blended *
        island(position) *
        ShoreFactor(water(position), shore.level, shore.coast);
      const height = shaped <= 0 ? 0 : Math.round(shaped);
      const biome = DominantBiome(options.biomes, weights);
      const color = BandColor(biome, height);
      cells.push(CreateCell(position, color, height));
    }
  }
  return cells;
}

function WaterShoreline(
  water: SampleNoise,
  options: TerrainOptions,
): { level: number; coast: number } {
  const percent = Math.min(1, Math.max(0, options.water.percent));
  if (percent <= 0) {
    return { level: Number.NEGATIVE_INFINITY, coast: Number.NEGATIVE_INFINITY };
  }

  const samples: number[] = [];
  for (let y = 0; y < options.size.height; y++) {
    for (let x = 0; x < options.size.width; x++) {
      samples.push(water({ x, y }));
    }
  }
  samples.sort((left, right) => left - right);
  return {
    level: Percentile(samples, percent),
    coast: Percentile(samples, Math.min(1, percent + WaterShore)),
  };
}

function Percentile(samples: number[], percent: number): number {
  const index = Math.ceil(percent * samples.length) - 1;
  return samples[Math.min(samples.length - 1, Math.max(0, index))];
}

function ShoreFactor(value: number, level: number, coast: number): number {
  if (value <= level) {
    return 0;
  }
  if (coast <= level || value >= coast) {
    return 1;
  }
  const t = (value - level) / (coast - level);
  return t * t * (3 - 2 * t);
}

function BiomeHeight(biome: Biome, elevation: number): number {
  const t = Math.min(1, Math.max(0, (elevation + 1) / 2));
  return biome.baseHeight + t * biome.heightVariation;
}

function BlendHeight(
  biomes: Biome[],
  weights: number[],
  elevation: number,
): number {
  let height = 0;
  for (let i = 0; i < biomes.length; i++) {
    height += weights[i] * BiomeHeight(biomes[i], elevation);
  }
  return height;
}

function BiomeWeights(
  temperature: number,
  moisture: number,
  biomes: Biome[],
): number[] {
  const spread = 2 * BiomeSpread * BiomeSpread;
  const weights = biomes.map((biome) => {
    const temperatureDelta = temperature - biome.temperature;
    const moistureDelta = moisture - biome.moisture;
    const distanceSquared =
      temperatureDelta * temperatureDelta + moistureDelta * moistureDelta;
    return Math.exp(-distanceSquared / spread);
  });
  const sum = weights.reduce((total, weight) => total + weight, 0);
  if (sum === 0) {
    return biomes.map(() => 1 / biomes.length);
  }
  return weights.map((weight) => weight / sum);
}

function DominantBiome(biomes: Biome[], weights: number[]): Biome {
  let dominant = 0;
  for (let i = 1; i < weights.length; i++) {
    if (weights[i] > weights[dominant]) {
      dominant = i;
    }
  }
  return biomes[dominant];
}

function BandColor(biome: Biome, height: number): string {
  const band = ColorBandFor(biome.colors, height);
  return VaryColor(band.color, band.variation);
}

function ColorBandFor(bands: ColorBand[], height: number): ColorBand {
  for (const band of bands) {
    if (height <= band.height) {
      return band;
    }
  }
  return bands[bands.length - 1];
}
