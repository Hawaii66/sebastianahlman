import alea from "alea";
import {
  createNoise2D,
  createNoise4D,
  type NoiseFunction2D,
  type NoiseFunction4D,
} from "simplex-noise";
import type {
  IslandOptions,
  NoiseOptions,
  Position,
  SampleNoise,
  Size,
} from "./types";

function EdgeNoise(noise: NoiseFunction2D, position: Position): number {
  const coast = noise(position.x / 64, position.y / 64);
  const detail = noise(position.x / 28 + 50, position.y / 28 + 50);
  return coast * 0.7 + detail * 0.3;
}

function IslandFalloff(
  squareDistance: number,
  edgeNoise: number,
  island: IslandOptions,
): number {
  if (squareDistance >= 1) {
    return 0;
  }

  const edgeStart = Math.min(
    island.max,
    Math.max(island.min, island.start + edgeNoise * island.variation),
  );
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

function Mask(
  noise: NoiseFunction2D,
  position: Position,
  size: Size,
  island: IslandOptions,
): number {
  const halfWidth = (size.width - 1) / 2;
  const halfHeight = (size.height - 1) / 2;
  const nx = halfWidth > 0 ? (position.x - halfWidth) / halfWidth : 0;
  const ny = halfHeight > 0 ? (position.y - halfHeight) / halfHeight : 0;
  const squareDistance = Math.max(Math.abs(nx), Math.abs(ny));
  return IslandFalloff(squareDistance, EdgeNoise(noise, position), island);
}

const WaveNoise: NoiseOptions = {
  scale: 16,
  octaves: 3,
  persistence: 0.5,
  lacunarity: 2,
};

function Fbm4(
  noise: NoiseFunction4D,
  position: Position,
  loopX: number,
  loopY: number,
  options: NoiseOptions,
): number {
  let amplitude = 1;
  let frequency = 1;
  let noiseHeight = 0;
  let maxAmplitude = 0;

  for (let i = 0; i < options.octaves; i++) {
    const sampleX = (position.x / options.scale) * frequency;
    const sampleY = (position.y / options.scale) * frequency;
    noiseHeight += noise(sampleX, sampleY, loopX, loopY) * amplitude;
    maxAmplitude += amplitude;
    amplitude *= options.persistence;
    frequency *= options.lacunarity;
  }

  return noiseHeight / maxAmplitude;
}

export function CreateWaveSampler(
  seed: string,
): (position: Position, loopX: number, loopY: number) => number {
  const prn = alea(`${seed}:waves`);
  const noise = createNoise4D(prn);
  return (position, loopX, loopY) =>
    Fbm4(noise, position, loopX, loopY, WaveNoise);
}

export function CreateNoise(seed: string, options: NoiseOptions): SampleNoise {
  const prn = alea(seed);
  const noise = createNoise2D(prn);
  return (position) => Fbm(noise, position, options);
}

export function CreateIslandMask(
  seed: string,
  size: Size,
  island: IslandOptions,
): SampleNoise {
  const prn = alea(`${seed}:island`);
  const noise = createNoise2D(prn);
  return (position) => Mask(noise, position, size, island);
}
