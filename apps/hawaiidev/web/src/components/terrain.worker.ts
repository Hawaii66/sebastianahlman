import {
  BoidsConfigs,
  CreateFlock,
  DefaultCycle,
} from "@sebastianahlman/boids";
import {
  CreateWaterWaves,
  GenerateTerrain,
  TerrainConfigs,
  type Terrain,
} from "@sebastianahlman/terrain";
import {
  buildLandMeshData,
  buildWaterMeshData,
  cellTables,
  type LandMeshData,
} from "./terrain-mesh-data";
import { hashSeed, mulberry32, typeForSeed } from "./terrain-seed";
import type {
  FlockPayload,
  TerrainWorkerRequest,
  WorldPayload,
} from "./terrain-world";

const FlightHeadroom = 10;
const CruiseHeadroom = 2;
const FlockMaxSpeed = 16;
const FlockMinSpeed = 7;
const EdgeMargin = 48;
const EdgeWeight = 5;
const Horizontal = 0.2;
const MapEdgeDrop = 5;
const FamilyMinSize = 30;
const FamilyMaxSize = 90;

/** Family counts and sizes are fixed for a seed (1–10 families, 30–90 each). */
function familiesForSeed(seed: string): number[] {
  const random = mulberry32(hashSeed(`${seed}:families`));
  const familyCount = 1 + Math.floor(random() * 10);
  const span = FamilyMaxSize - FamilyMinSize + 1;
  const families: number[] = [];
  for (let i = 0; i < familyCount; i++) {
    families.push(FamilyMinSize + Math.floor(random() * span));
  }
  return families;
}

function terrainPeak(terrain: Terrain): number {
  let peak = 0;
  for (const cell of terrain.cells) {
    if (cell.height > peak) {
      peak = cell.height;
    }
  }
  return peak;
}

function flightSize(terrain: Terrain, peak: number) {
  return {
    width: terrain.size.width,
    height: peak + FlightHeadroom,
    depth: terrain.size.height,
  };
}

function groundAt(terrain: Terrain, x: number, z: number): number {
  const { width, height } = terrain.size;
  const ix = Math.min(width - 1, Math.max(0, Math.floor(x)));
  const iz = Math.min(height - 1, Math.max(0, Math.floor(z)));
  return terrain.cells[iz * width + ix]?.height ?? 0;
}

function terrainFor(type: string, seed: string): Terrain {
  const config =
    TerrainConfigs.find((entry) => entry.key === type) ?? TerrainConfigs[0];
  if (!config) {
    throw new Error("No terrain configs");
  }
  return GenerateTerrain(config.value(seed));
}

function flockPayload(
  terrain: Terrain,
  seed: string,
  families: number[],
): FlockPayload {
  const config = BoidsConfigs[0];
  if (!config) {
    throw new Error("No boids configs");
  }
  const options = config.value();
  const peak = terrainPeak(terrain);
  const flock = CreateFlock({
    ...options,
    seed,
    count: families.reduce((sum, n) => sum + n, 0),
    families,
    size: flightSize(terrain, peak),
    cruiseHeight: peak + CruiseHeadroom,
    steering: {
      ...options.steering,
      maxSpeed: FlockMaxSpeed,
      minSpeed: FlockMinSpeed,
      level: Horizontal,
      bounds: { weight: EdgeWeight, margin: EdgeMargin },
    },
    ground: (x, z) => groundAt(terrain, x, z),
    water: (x, z) => groundAt(terrain, x, z) <= 0,
    cycle: DefaultCycle,
  });
  return {
    boids: flock.boids,
    size: flock.size,
    steering: flock.steering,
    time: flock.time,
    cycle: flock.cycle,
    cruiseHeight: flock.cruiseHeight,
  };
}

function boundsFromLand(
  land: LandMeshData,
  flock: FlockPayload,
): WorldPayload["bounds"] {
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  const { positions } = land;
  if (positions.length === 0) {
    minX = -land.width / 2;
    maxX = land.width / 2;
    minY = 0;
    maxY = 0;
    minZ = -land.height / 2;
    maxZ = land.height / 2;
  } else {
    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i] ?? 0;
      const y = positions[i + 1] ?? 0;
      const z = positions[i + 2] ?? 0;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    }
  }
  const bottom = Math.min(minY, -MapEdgeDrop);
  const ceiling = flock.size.height;
  const centerY = (bottom + ceiling) / 2;
  const sizeY = Math.max(maxY - minY, ceiling - bottom);
  return {
    center: [(minX + maxX) / 2, centerY, (minZ + maxZ) / 2],
    size: [maxX - minX, sizeY, maxZ - minZ],
  };
}

function collectTransfers(payload: WorldPayload): ArrayBuffer[] {
  return [
    payload.heights.buffer as ArrayBuffer,
    payload.colors.buffer as ArrayBuffer,
    payload.waves.frames.buffer as ArrayBuffer,
    payload.waves.amplitudes.buffer as ArrayBuffer,
    payload.land.positions.buffer as ArrayBuffer,
    payload.land.colors.buffer as ArrayBuffer,
    payload.water.positions.buffer as ArrayBuffer,
    payload.water.colors.buffer as ArrayBuffer,
    payload.water.normals.buffer as ArrayBuffer,
    payload.water.bindingVertex.buffer as ArrayBuffer,
    payload.water.bindingCell.buffer as ArrayBuffer,
    payload.water.bindingAbove.buffer as ArrayBuffer,
  ];
}

self.onmessage = (event: MessageEvent<TerrainWorkerRequest>) => {
  const { id, seed, type: typeOverride } = event.data;
  const type =
    typeOverride && TerrainConfigs.some((entry) => entry.key === typeOverride)
      ? typeOverride
      : typeForSeed(seed);
  const terrain = terrainFor(type, seed);
  const waves = CreateWaterWaves(terrain, seed);
  const { heights, colors } = cellTables(terrain);
  const land = buildLandMeshData(terrain, waves.amplitudes);
  const water = buildWaterMeshData(terrain);
  const flock = flockPayload(terrain, seed, familiesForSeed(seed));
  const payload: WorldPayload = {
    id,
    seed,
    type,
    terrain,
    heights,
    colors,
    waves,
    land,
    water,
    flock,
    bounds: boundsFromLand(land, flock),
  };
  self.postMessage(payload, { transfer: collectTransfers(payload) });
};
