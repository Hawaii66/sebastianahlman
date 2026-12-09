import type {
    Biome,
    ColorBand,
    Height,
    NoiseOptions,
    Size,
    TerrainOptionsWithDefaults,
} from "./types";

const DefaultSize: Size = { width: 256, height: 256 };
const DefaultGrassColors = ["#00ff00", "#00cc00", "#009900"];
const DefaultWaterColors = ["#0000ff", "#0000cc", "#000099"];
const DefaultMountainColors = ["#964B00", "#8B4513", "#A0522D"];
const DefaultDesertColors = ["#ffff00", "#ffcc00", "#ff9900"];
const DefaultSnowColors = ["#ffffff", "#f0f0f0", "#e0e0e0"];

const GrassHeight: Height = { baseHeight: 1, heightVariation: 4 };
const DesertHeight: Height = { baseHeight: 1, heightVariation: 1 };
const MountainHeight: Height = { baseHeight: 12, heightVariation: 16 };

const DefaultBiomeNoise: NoiseOptions = {
    scale: 72,
    octaves: 4,
    persistence: 0.5,
    lacunarity: 2,
};

const DefaultWaterNoise: NoiseOptions = {
    scale: 220,
    octaves: 3,
    persistence: 0.5,
    lacunarity: 2,
};

function Bands(low: string[]): ColorBand[] {
    return [
        { height: 0, colors: DefaultWaterColors },
        { height: 4, colors: low },
        { height: 16, colors: DefaultMountainColors },
        { height: Number.POSITIVE_INFINITY, colors: DefaultSnowColors },
    ];
}

const GrassBands = Bands(DefaultGrassColors);
const DesertBands = Bands(DefaultDesertColors);
const MountainBands = Bands(DefaultMountainColors);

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
                water: { percent: 0.2, noise: {
                        scale: 150,
                        octaves: 4,
                        persistence: 0.5,
                        lacunarity: 2,
                    }},
                biomes: [
                    Place(GrassHeight, GrassBands, -0.7, 0.7),
                    Place(DesertHeight, DesertBands, 0, 0),
                    Place(MountainHeight, MountainBands, 0.7, 0.7),
                ],
            }),
        },
    ];
