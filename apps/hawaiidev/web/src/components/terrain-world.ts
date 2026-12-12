import type {
  Boid,
  CycleConfig,
  Size,
  SteeringConfig,
} from "@sebastianahlman/boids";
import type { Terrain, WaterWaves } from "@sebastianahlman/terrain";
import type { LandMeshData, WaterMeshData } from "./terrain-mesh-data";

export type TerrainWorkerRequest = {
  id: number;
  seed: string;
  /** When set, skip weighted type-from-seed and use this preset key. */
  type?: string;
};

export type FlockPayload = {
  boids: Boid[];
  size: Size;
  steering: SteeringConfig;
  time: number;
  cycle: CycleConfig | null;
  cruiseHeight: number | null;
};

export type WorldPayload = {
  id: number;
  seed: string;
  type: string;
  terrain: Terrain;
  heights: Float32Array;
  colors: Float32Array;
  waves: WaterWaves;
  land: LandMeshData;
  water: WaterMeshData;
  flock: FlockPayload;
  bounds: {
    center: [number, number, number];
    size: [number, number, number];
  };
};
