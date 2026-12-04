import type { Position, SampleNoise, TerrainOptions } from "./types";
import alea from "alea";
import { createNoise2D, type NoiseFunction2D } from "simplex-noise";

function IslandFalloff(x: number, z: number, size: number): number {
  if (!(size > 0)) {
    return 0;
  }

  const distance = Math.hypot(x, z) / size;
  if (distance >= 1) {
    return 0;
  }

  const edgeStart = 0.9;
  if (distance <= edgeStart) {
    return 1;
  }

  const t = (distance - edgeStart) / (1 - edgeStart);
  const smooth = t * t * (3 - 2 * t);
  return 1 - smooth;
}

function Noise(noise:NoiseFunction2D,position:Position,config:TerrainOptions):number{
    let amplitude = 1;
    let frequency = 1;
    let noiseHeight = 0;
    let maxAmplitude = 0;

    for (let i = 0; i < config.noise.octaves; i++) {
        const sampleX = position.x / config.noise.scale * frequency;
        const sampleY = position.y / config.noise.scale * frequency;

        const perlinValue = noise(sampleX, sampleY);
        noiseHeight += perlinValue * amplitude;
        maxAmplitude += amplitude;
        amplitude *= config.noise.persistence;
        frequency *= config.noise.lacunarity;
    }
    
    const normalizedHeight = (noiseHeight / maxAmplitude);

    const centerX = (config.size.width - 1) / 2;
    const centerY = (config.size.height - 1) / 2;
    const radius = Math.min(config.size.width, config.size.height) / 2;
    const islandFallof = IslandFalloff(
        position.x - centerX,
        position.y - centerY,
        radius,
    );

    return normalizedHeight * islandFallof + (islandFallof - 1);
}

export function CreateNoise(config:TerrainOptions):SampleNoise {
    const prn = alea(config.seed);
    const noise = createNoise2D(prn);

    return (position) => Noise(noise, position, config);
}