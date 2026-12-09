export type Size = {
  width: number;
  height: number;
};

export type Position = {
  x: number;
  y: number;
};

export type Height = {
  baseHeight: number;
  heightVariation: number;
};

export type ColorBand = {
  height: number;
  color: string;
  variation: number;
};

export type Biome = Height & {
  temperature: number;
  moisture: number;
  colors: ColorBand[];
};

export type NoiseOptions = {
  octaves: number;
  persistence: number;
  lacunarity: number;
  scale: number;
};

export type WaterOptions = {
  percent: number;
  noise: NoiseOptions;
};

export type IslandOptions = {
  start: number;
  variation: number;
  min: number;
  max: number;
};

export type TerrainOptions = {
  size: Size;
  seed: string;
  noise: NoiseOptions;
  biomeNoise: NoiseOptions;
  water: WaterOptions;
  island: IslandOptions;
  biomes: Biome[];
};

export type TerrainOptionsWithDefaults = (seed: string) => TerrainOptions;

export type Cell = {
  color: string;
  height: number;
  position: Position;
};

export type Terrain = {
  cells: Cell[];
  size: Size;
};

export type WaterWaves = {
  frames: Float32Array;
  frameCount: number;
  cellCount: number;
  amplitude: number;
  amplitudes: Float32Array;
};

export type SampleNoise = (position: Position) => number;
