import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  AmplitudeTerrain,
  DesertTerrain,
  GenerateTerrain,
  GrassTerrain,
  LavaTerrain,
  MountainTerrain,
  type Terrain,
  type TerrainOptionsWithDefaults,
  WaterTerrain,
} from "@sebastianahlman/terrain";

export const DefaultSeed = "default";

export const DefaultTerrains: Record<string, TerrainOptionsWithDefaults> = {
  grass: GrassTerrain,
  mountain: MountainTerrain,
  amplitude: AmplitudeTerrain,
  water: WaterTerrain,
  lava: LavaTerrain,
  desert: DesertTerrain,
};

function colorToRgb(color: string): [number, number, number] {
  const hex = color.startsWith("#") ? color.slice(1) : color;
  const expanded =
    hex.length === 3
      ? hex
          .split("")
          .map((channel) => channel + channel)
          .join("")
      : hex;
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) {
    throw new Error(`Unsupported terrain color: ${color}`);
  }
  const value = Number.parseInt(expanded, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function terrainToPpm(terrain: Terrain): Uint8Array {
  const { width, height } = terrain.size;
  const header = new TextEncoder().encode(`P6\n${width} ${height}\n255\n`);
  const pixels = new Uint8Array(header.length + width * height * 3);
  pixels.set(header);

  let offset = header.length;
  for (const cell of terrain.cells) {
    const [red, green, blue] = colorToRgb(cell.color);
    pixels[offset] = red;
    pixels[offset + 1] = green;
    pixels[offset + 2] = blue;
    offset += 3;
  }

  return pixels;
}

export function generateDefaultTerrains(
  outputDir: string,
  seed = DefaultSeed,
): string[] {
  mkdirSync(outputDir, { recursive: true });
  const written: string[] = [];

  for (const [name, config] of Object.entries(DefaultTerrains)) {
    const terrain = GenerateTerrain(config(seed));
    const path = join(outputDir, `${name}.ppm`);
    writeFileSync(path, terrainToPpm(terrain));
    written.push(path);
  }

  return written;
}
