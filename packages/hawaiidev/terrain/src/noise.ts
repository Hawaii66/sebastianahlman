import alea from "alea";
import { createNoise2D, type NoiseFunction2D } from "simplex-noise";
import type { NoiseOptions, Position, SampleNoise, Size } from "./types";

function EdgeNoise(noise: NoiseFunction2D, position: Position): number {
  const coast = noise(position.x / 64, position.y / 64);
  const detail = noise(position.x / 28 + 50, position.y / 28 + 50);
  return coast * 0.7 + detail * 0.3;
}

function IslandFalloff(squareDistance: number, edgeNoise: number): number {
  if (squareDistance >= 1) {
    return 0;
  }

  const edgeStart = Math.min(0.97, Math.max(0.72, 0.92 + edgeNoise * 0.16));
  if (squareDistance <= edgeStart) {
    return 1;
  }

  const t = (squareDistance - edgeStart) / (1 - edgeStart);
  const smooth = t * t * (3 - 2 * t);
  return 1 - smooth;
}

function Fbm(
  noise: NoiseFunction2D,
  position: Position,
  options: NoiseOptions,
): number {
  let amplitude = 1;
  let frequency = 1;
  let noiseHeight = 0;
  let maxAmplitude = 0;

  for (let i = 0; i < options.octaves; i++) {
    const sampleX = (position.x / options.scale) * frequency;
    const sampleY = (position.y / options.scale) * frequency;

    const perlinValue = noise(sampleX, sampleY);
    noiseHeight += perlinValue * amplitude;
    maxAmplitude += amplitude;
    amplitude *= options.persistence;
    frequency *= options.lacunarity;
  }

  return noiseHeight / maxAmplitude;
}

function Mask(noise: NoiseFunction2D, position: Position, size: Size): number {
  const halfWidth = (size.width - 1) / 2;
  const halfHeight = (size.height - 1) / 2;
  const nx = halfWidth > 0 ? (position.x - halfWidth) / halfWidth : 0;
  const ny = halfHeight > 0 ? (position.y - halfHeight) / halfHeight : 0;
  const squareDistance = Math.max(Math.abs(nx), Math.abs(ny));
  return IslandFalloff(squareDistance, EdgeNoise(noise, position));
}

export function CreateNoise(seed: string, options: NoiseOptions): SampleNoise {
  const prn = alea(seed);
  const noise = createNoise2D(prn);
  return (position) => Fbm(noise, position, options);
}

export function CreateIslandMask(seed: string, size: Size): SampleNoise {
  const prn = alea(`${seed}:island`);
  const noise = createNoise2D(prn);
  return (position) => Mask(noise, position, size);
}
