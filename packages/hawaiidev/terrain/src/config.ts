import type {
  Biome,
  ColorBand,
  Height,
  NoiseOptions,
  Size,
  TerrainOptionsWithDefaults,
} from "./types";

const DefaultSize: Size = { width: 128, height: 128 };
const DefaultGrassColor = "#00cc00";
const DefaultWaterColor = "#0000cc";
const DefaultMountainColor = "#8B4513";
const DefaultDesertColor = "#ffcc00";
const DefaultSnowColor = "#f0f0f0";

const GrassHeight: Height = { baseHeight: 1, heightVariation: 4 };
const DesertHeight: Height = { baseHeight: 1, heightVariation: 1 };
const MountainHeight: Height = { baseHeight: 6, heightVariation: 12 };

const DefaultBiomeNoise: NoiseOptions = {
  scale: 72,
  octaves: 4,
  persistence: 0.5,
  lacunarity: 2,
};

const DefaultIsland = {
  start: 0.85,
  variation: 0.16,
  min: 0.72,
  max: 0.97,
};

function Bands(low: string, variation: number): ColorBand[] {
  return [
    { height: 0, color: DefaultWaterColor, variation: 0.25 },
    { height: 4, color: low, variation },
    { height: 10, color: DefaultMountainColor, variation: 0.1 },
    {
      height: Number.POSITIVE_INFINITY,
      color: DefaultSnowColor,
      variation: 0.08,
    },
  ];
}

const GrassBands = Bands(DefaultGrassColor, 0.2);
const DesertBands = Bands(DefaultDesertColor, 0.1);
const MountainBands = Bands(DefaultMountainColor, 0.16);

/** Rare prism palette: violet water, magenta flats, cyan ridges, gold crowns. */
const AuroraBands: ColorBand[] = [
  { height: 0, color: "#14082e", variation: 0.2 },
  { height: 3, color: "#ff2d95", variation: 0.18 },
  { height: 7, color: "#00e5c0", variation: 0.14 },
  { height: 12, color: "#7c5cff", variation: 0.12 },
  {
    height: Number.POSITIVE_INFINITY,
    color: "#ffe566",
    variation: 0.1,
  },
];
const AuroraLow: Height = { baseHeight: 2, heightVariation: 5 };
const AuroraHigh: Height = { baseHeight: 8, heightVariation: 14 };

/** Rare volcanic palette: pitch water, basalt, molten orange, white-hot rim. */
const MagmaBands: ColorBand[] = [
  { height: 0, color: "#050208", variation: 0.12 },
  { height: 2, color: "#1a0f0c", variation: 0.16 },
  { height: 5, color: "#3d1410", variation: 0.14 },
  { height: 8, color: "#ff3b00", variation: 0.22 },
  { height: 11, color: "#ffb000", variation: 0.16 },
  {
    height: Number.POSITIVE_INFINITY,
    color: "#fff4d6",
    variation: 0.08,
  },
];
const MagmaShelf: Height = { baseHeight: 1, heightVariation: 3 };
const MagmaPeak: Height = { baseHeight: 10, heightVariation: 16 };

function Place(
  height: Height,
  colors: ColorBand[],
  temperature: number,
  moisture: number,
): Biome {
  return { ...height, colors, temperature, moisture };
}

export const TerrainConfigs: {
  key: string;
  value: TerrainOptionsWithDefaults;
}[] = [
  {
    key: "Grass",
    value: (seed) => ({
      size: DefaultSize,
      seed: seed,
      noise: {
        scale: 20,
        octaves: 4,
        persistence: 0.5,
        lacunarity: 2,
      },
      biomeNoise: DefaultBiomeNoise,
      water: {
        percent: 0.2,
        noise: {
          scale: 220,
          octaves: 6,
          persistence: 0.5,
          lacunarity: 2,
        },
      },
      island: DefaultIsland,
      biomes: [
        Place(GrassHeight, GrassBands, 0, 0),
        Place(DesertHeight, DesertBands, 0.8, 0.4),
        Place(MountainHeight, MountainBands, -0.7, -0.35),
      ],
    }),
  },
  {
    key: "GrassIsland",
    value: (seed) => ({
      size: DefaultSize,
      seed: seed,
      noise: {
        scale: 20,
        octaves: 4,
        persistence: 0.5,
        lacunarity: 2,
      },
      biomeNoise: DefaultBiomeNoise,
      water: {
        percent: 0.2,
        noise: {
          scale: 220,
          octaves: 6,
          persistence: 0.5,
          lacunarity: 2,
        },
      },
      island: {
        start: 0.2,
        variation: 0.8,
        min: 0,
        max: 0.97,
      },
      biomes: [
        Place(GrassHeight, GrassBands, 0, 0),
        Place(DesertHeight, DesertBands, 0.8, 0.4),
        Place(MountainHeight, MountainBands, -0.7, -0.35),
      ],
    }),
  },
  {
    key: "Mountain",
    value: (seed) => ({
      size: DefaultSize,
      seed: seed,
      noise: {
        scale: 30,
        octaves: 6,
        persistence: 0.5,
        lacunarity: 2,
      },
      biomeNoise: { ...DefaultBiomeNoise, scale: 84 },
      water: {
        percent: 0.08,
        noise: {
          scale: 300,
          octaves: 8,
          persistence: 0.5,
          lacunarity: 2,
        },
      },
      island: DefaultIsland,
      biomes: [
        Place(MountainHeight, MountainBands, 0, 0),
        Place(GrassHeight, GrassBands, 0.5, 0.25),
        Place(DesertHeight, DesertBands, 0.15, 0.55),
      ],
    }),
  },
  {
    key: "Desert",
    value: (seed) => ({
      size: DefaultSize,
      seed: seed,
      noise: {
        scale: 25,
        octaves: 3,
        persistence: 0.5,
        lacunarity: 2,
      },
      biomeNoise: { ...DefaultBiomeNoise, scale: 76 },
      water: {
        percent: 0.2,
        noise: {
          scale: 150,
          octaves: 4,
          persistence: 0.5,
          lacunarity: 2,
        },
      },
      island: DefaultIsland,
      biomes: [
        Place(GrassHeight, GrassBands, -0.7, 0.7),
        Place(DesertHeight, DesertBands, 0, 0),
        Place(MountainHeight, MountainBands, 0.7, 0.7),
      ],
    }),
  },
  {
    key: "Aurora",
    value: (seed) => ({
      size: DefaultSize,
      seed: seed,
      noise: {
        scale: 22,
        octaves: 5,
        persistence: 0.55,
        lacunarity: 2.1,
      },
      biomeNoise: { ...DefaultBiomeNoise, scale: 64 },
      water: {
        percent: 0.22,
        noise: {
          scale: 180,
          octaves: 6,
          persistence: 0.5,
          lacunarity: 2,
        },
      },
      island: {
        start: 0.35,
        variation: 0.7,
        min: 0.05,
        max: 0.98,
      },
      biomes: [
        Place(AuroraLow, AuroraBands, 0, 0),
        Place(AuroraHigh, AuroraBands, -0.55, -0.4),
        Place(DesertHeight, AuroraBands, 0.75, 0.35),
      ],
    }),
  },
  {
    key: "Magma",
    value: (seed) => ({
      size: DefaultSize,
      seed: seed,
      noise: {
        scale: 18,
        octaves: 7,
        persistence: 0.62,
        lacunarity: 2.25,
      },
      biomeNoise: { ...DefaultBiomeNoise, scale: 48, octaves: 5 },
      water: {
        percent: 0.14,
        noise: {
          scale: 110,
          octaves: 5,
          persistence: 0.55,
          lacunarity: 2.2,
        },
      },
      island: {
        start: 0.45,
        variation: 0.65,
        min: 0.1,
        max: 0.99,
      },
      biomes: [
        Place(MagmaPeak, MagmaBands, 0, 0),
        Place(MagmaShelf, MagmaBands, 0.65, -0.5),
        Place(MountainHeight, MagmaBands, -0.4, 0.7),
      ],
    }),
  },
];
