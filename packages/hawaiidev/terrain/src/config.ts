import type { Height, Size, TerrainOptionsWithDefaults } from "./types";

const DefaultSize: Size = { width: 256, height: 256 };
const DefaultGrassColors = ["#00ff00", "#00cc00", "#009900"];
const DefaultWaterColors = ["#0000ff", "#0000cc", "#000099"];
const DefaultMountainColors = ["#964B00", "#8B4513", "#A0522D"];
const DefaultDesertColors = ["#ffff00", "#ffcc00", "#ff9900"];
const DefaultSnowColors = ["#ffffff", "#f0f0f0", "#e0e0e0"];

const DefaultWaterHeight:Height = {baseHeight:0, heightVariation:0};
const DefaultGrassHeight:Height = {baseHeight:3, heightVariation:1};
const DefaultDesertHeight:Height = {baseHeight:2, heightVariation:1};
const DefaultMountainHeight:Height = {baseHeight:6, heightVariation:2};
const DefaultSnowHeight:Height = {baseHeight:8, heightVariation:1};

export const TerrainConfigs: { key: string, value: TerrainOptionsWithDefaults }[] = [
    {
        key: "Grass", 
        value: (seed) => ({
            size: DefaultSize,
            seed: seed,
            noise: {
                scale: 20,
                octaves: 4,
                persistence: 0.5,
                lacunarity: 2
            },
            height: {
                bands: [
                    { noiseHeight: -0.35, colors: DefaultWaterColors, ...DefaultWaterHeight },
                    { noiseHeight: 0.3, colors: DefaultGrassColors, ...DefaultGrassHeight },
                    { noiseHeight: 0.8, colors: DefaultMountainColors, ...DefaultMountainHeight },
                    { noiseHeight: 1.0, colors: DefaultSnowColors, ...DefaultSnowHeight }
                ]
            }
        })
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
                lacunarity: 2
            },
            height: {
                bands: [
                    { noiseHeight: -0.2, colors: DefaultWaterColors, ...DefaultWaterHeight },
                    { noiseHeight: 0.0, colors: DefaultGrassColors, ...DefaultGrassHeight },
                    { noiseHeight: 0.4, colors: DefaultMountainColors, ...DefaultMountainHeight },
                    { noiseHeight: 1.0, colors: DefaultSnowColors, ...DefaultSnowHeight }
                ]
            }
        })
    },
    {
        key: "Water", 
        value: (seed) => ({
            size: DefaultSize,
            seed: seed,
            noise: {
                scale: 15,
                octaves: 4,
                persistence: 0.5,
                lacunarity: 2
            },
            height: {
                bands: [
                    { noiseHeight: 0.2, colors: DefaultWaterColors, ...DefaultWaterHeight },
                    { noiseHeight: 1.0, colors: DefaultGrassColors, ...DefaultGrassHeight },
                ]
            }
        })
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
                lacunarity: 2
            },
            height: {
                bands: [
                    { noiseHeight: -0.2, colors: DefaultWaterColors, ...DefaultWaterHeight },
                    { noiseHeight: 0.3, colors: DefaultDesertColors, ...DefaultDesertHeight },
                    { noiseHeight: 1.0, colors: DefaultMountainColors, ...DefaultMountainHeight },
                ]
            }
        })
    }
];
