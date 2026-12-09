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
        { height: Number.POSITIVE_INFINITY, color: DefaultSnowColor, variation: 0.08 },
    ];
}

const GrassBands = Bands(DefaultGrassColor, 0.2);
const DesertBands = Bands(DefaultDesertColor, 0.1);
const MountainBands = Bands(DefaultMountainColor, 0.16);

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
                    percent: 0.2, noise: {
                        scale: 220,
                        octaves: 6,
                        persistence: 0.5,
                        lacunarity: 2,
                    }
                },
                island: DefaultIsland,
                biomes: [
                    Place(GrassHeight, GrassBands, 0, 0),
                    Place(DesertHeight, DesertBands, 0.8, 0.4),
                    Place(MountainHeight, MountainBands, -0.7, -0.35),
                ],
            }),
        }, {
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
                    percent: 0.2, noise: {
                        scale: 220,
                        octaves: 6,
                        persistence: 0.5,
                        lacunarity: 2,
                    }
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
                    percent: 0.08, noise: {
                        scale: 300,
                        octaves: 8,
                        persistence: 0.5,
                        lacunarity: 2,
                    }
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
                    percent: 0.2, noise: {
                        scale: 150,
                        octaves: 4,
                        persistence: 0.5,
                        lacunarity: 2,
                    }
                },
                island: DefaultIsland,
                biomes: [
                    Place(GrassHeight, GrassBands, -0.7, 0.7),
                    Place(DesertHeight, DesertBands, 0, 0),
                    Place(MountainHeight, MountainBands, 0.7, 0.7),
                ],
            }),
        },
    ];
