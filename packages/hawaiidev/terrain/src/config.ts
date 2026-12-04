import type { Size, TerrainOptionsWithDefaults } from "./types";

const DefaultSize: Size = { width: 256, height: 256 };
const DefaultGrassColors = ["#00ff00", "#00cc00", "#009900"];
const DefaultWaterColors = ["#0000ff", "#0000cc", "#000099"];

export const GrassTerrain: TerrainOptionsWithDefaults = (seed) => ({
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
            { height: -0.35, colors: DefaultWaterColors }, 
            { height: 0.3, colors: DefaultGrassColors }, 
            { height: 0.8, colors: ["#964B00"] }, 
            { height: 1.0, colors: ["#ffffff"] } 
        ]
    }
})

export const MountainTerrain: TerrainOptionsWithDefaults = (seed) => ({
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
            { height: -0.2, colors: DefaultWaterColors }, 
            { height: 0.0, colors: DefaultGrassColors }, 
            { height: 0.5, colors: ["#964B00"] }, 
            { height: 1.0, colors: ["#ffffff"] } 
        ]
    }
})

export const AmplitudeTerrain: TerrainOptionsWithDefaults = (seed) => ({
    size: DefaultSize,
    seed: seed,
    noise: {
        scale: 10,
        octaves: 8,
        persistence: 0.5,
        lacunarity: 2
    },
    height: {
        bands: [
            { height: -0.2, colors: DefaultWaterColors }, 
            { height: 0.0, colors: DefaultGrassColors }, 
            { height: 0.5, colors: ["#964B00"] }, 
            { height: 1.0, colors: ["#ffffff"] } 
        ]
    }
})

export const WaterTerrain: TerrainOptionsWithDefaults = (seed) => ({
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
            { height: -0.2, colors: DefaultWaterColors }, 
            { height: 0.0, colors: ["#00ffff"] }, 
            { height: 0.5, colors: ["#964B00"] }, 
            { height: 1.0, colors: ["#ffffff"] } 
        ]
    }
})

export const LavaTerrain: TerrainOptionsWithDefaults = (seed) => ({
    size: DefaultSize,
    seed: seed,
    noise: {
        scale: 20,
        octaves: 5,
        persistence: 0.5,
        lacunarity: 2
    },
    height: {
        bands: [
            { height: -0.2, colors: ["#000000"] }, 
            { height: 0.0, colors: ["#ff4500"] }, 
            { height: 0.5, colors: ["#ff6347"] }, 
            { height: 1.0, colors: ["#ffffff"] } 
        ]
    }
})

export const DesertTerrain: TerrainOptionsWithDefaults = (seed) => ({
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
            { height: -0.2, colors: DefaultWaterColors }, 
            { height: 0.0, colors: ["#ffff00"] }, 
            { height: 0.5, colors: ["#964B00"] }, 
            { height: 1.0, colors: ["#ffffff"] } 
        ]
    }
})