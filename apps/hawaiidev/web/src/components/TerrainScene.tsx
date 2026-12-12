import {
  BoidsConfigs,
  CreateFlock,
  DefaultCycle,
  type Flock,
  StepFlock,
} from "@sebastianahlman/boids";
import {
  ColorToRgb,
  CreateWaterWaves,
  GenerateTerrain,
  GetCell,
  type Terrain,
  TerrainConfigs,
  type WaterWaves,
} from "@sebastianahlman/terrain";
import { useEffect, useRef, useState } from "react";
import {
  AmbientLight,
  BufferGeometry,
  Color,
  ConeGeometry,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderTarget,
  WebGLRenderer,
} from "three";

const DefaultSeed = "default";
const DefaultType = "Grass";
const ViewDirection = new Vector3(0.5, 0.62, 1).normalize();
const Direction = new Vector3();
const MinPolar = 0.18;
const MaxPolar = Math.PI / 2 - 0.05;
const WaveLoopMs = 24000;
const MapEdgeDrop = 5;
const MapEdgeColor = "#808080";
const FlightHeadroom = 10;
const CruiseHeadroom = 2;
const FamilyMinSize = 30;
const FamilyMaxSize = 90;
const FlockMaxSpeed = 16;
const FlockMinSpeed = 7;
const EdgeMargin = 48;
const EdgeWeight = 5;
const Horizontal = 0.2;
const OrbitSpin = 0.12;
const OrbitFit = 0.82;
const RerollDuration = 0.55;
const RerollStagger = 0.45;
const BirdFadeDuration = 0.4;
const EnableBirds = true;
const EnableRerollAnim = true;
const DisposeDelayMs = 2000;
const PrecomputeDelayMs = 800;
const LatticeInset = 0.001;
const BirdDummy = new Object3D();
const BirdHeading = new Vector3();
const BirdForward = new Vector3(0, 0, 1);
const BirdTint = new Color();
const BirdPalette = [
  0x7c3aed, // purple
  0xf97316, // orange
  0x22d3ee, // cyan
  0xfacc15, // yellow
  0x14b8a6, // teal
  0xef4444, // red
  0x84cc16, // lime
  0xec4899, // pink
] as const;

type Bounds = {
  center: Vector3;
  size: Vector3;
};

type WaterCorner = {
  x: number;
  y: number;
  z: number;
  cell: number | null;
  above?: boolean;
};

type WaterSurface = {
  geometry: BufferGeometry;
  positions: Float32Array;
  attribute: Float32BufferAttribute;
  bindingVertex: Uint32Array;
  bindingCell: Uint32Array;
  bindingAbove: Uint8Array;
};

type WaterPlayback = {
  surface: WaterSurface;
  waves: WaterWaves;
};

type LandLattice = {
  geometry: BufferGeometry;
  positions: Float32Array;
  colors: Float32Array;
  positionAttr: Float32BufferAttribute;
  colorAttr: Float32BufferAttribute;
  bindingVertex: Uint32Array;
  bindingCell: Uint32Array;
  bindingLocalY: Float32Array;
  width: number;
  depth: number;
};

type WorldBundle = {
  seed: string;
  terrain: Terrain;
  waves: WaterWaves;
  landGeometry: BufferGeometry;
  heights: Float32Array;
  colors: Float32Array;
  water: WaterSurface;
  flock: Flock;
  bounds: Bounds;
};

type RerollAnim = {
  fromHeights: Float32Array;
  toHeights: Float32Array;
  fromColors: Float32Array;
  toColors: Float32Array;
  delays: Float32Array;
  displayHeights: Float32Array;
  displayColors: Float32Array;
  switched: Uint8Array;
  start: number;
  duration: number;
  next: WorldBundle;
};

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

function randomFamilies(): number[] {
  const familyCount = 1 + Math.floor(Math.random() * 10);
  const span = FamilyMaxSize - FamilyMinSize + 1;
  const families: number[] = [];
  for (let i = 0; i < familyCount; i++) {
    families.push(FamilyMinSize + Math.floor(Math.random() * span));
  }
  return families;
}

function flockFor(terrain: Terrain, seed: string): Flock {
  const config = BoidsConfigs[0];
  if (!config) {
    throw new Error("No boids configs");
  }
  const options = config.value();
  const peak = terrainPeak(terrain);
  const families = randomFamilies();
  return CreateFlock({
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
}

function birdGeometry(): ConeGeometry {
  const geometry = new ConeGeometry(0.7, 2.6, 5);
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, 0.7, 0);
  return geometry;
}

function setBirdOpacity(mesh: InstancedMesh | null, opacity: number) {
  if (!mesh) {
    return;
  }
  const material = mesh.material;
  if (Array.isArray(material)) {
    for (const entry of material) {
      if (entry instanceof MeshLambertMaterial) {
        entry.transparent = opacity < 0.999;
        entry.opacity = opacity;
        entry.depthWrite = opacity >= 0.999;
        entry.needsUpdate = true;
      }
    }
    return;
  }
  if (material instanceof MeshLambertMaterial) {
    material.transparent = opacity < 0.999;
    material.opacity = opacity;
    material.depthWrite = opacity >= 0.999;
    material.needsUpdate = true;
  }
}

function createBirds(flock: Flock): InstancedMesh {
  const count = flock.boids.length;
  const mesh = new InstancedMesh(
    birdGeometry(),
    new MeshLambertMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 1,
    }),
    Math.max(count, 1),
  );
  mesh.count = count;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  for (let i = 0; i < count; i++) {
    const family = flock.boids[i]?.family ?? 0;
    const shade = BirdPalette[family % BirdPalette.length] ?? BirdPalette[0];
    BirdTint.setHex(shade);
    const jitter = 0.9 + ((i * 17) % 21) / 100;
    BirdTint.multiplyScalar(jitter);
    mesh.setColorAt(i, BirdTint);
  }
  if (mesh.instanceColor) {
    mesh.instanceColor.setUsage(DynamicDrawUsage);
    mesh.instanceColor.needsUpdate = true;
  }
  return mesh;
}

function writeBirds(mesh: InstancedMesh, flock: Flock) {
  const originX = flock.size.width / 2;
  const originZ = flock.size.depth / 2;
  mesh.count = flock.boids.length;
  for (let i = 0; i < flock.boids.length; i++) {
    const boid = flock.boids[i];
    if (!boid) {
      continue;
    }
    BirdDummy.position.set(
      boid.position.x - originX,
      boid.position.y,
      boid.position.z - originZ,
    );
    BirdHeading.set(boid.velocity.x, boid.velocity.y, boid.velocity.z);
    if (BirdHeading.lengthSq() > 1e-8) {
      BirdHeading.normalize();
      BirdDummy.quaternion.setFromUnitVectors(BirdForward, BirdHeading);
    } else {
      BirdDummy.quaternion.identity();
    }
    BirdDummy.updateMatrix();
    mesh.setMatrixAt(i, BirdDummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

function disposeBirds(mesh: InstancedMesh) {
  mesh.geometry.dispose();
  const material = mesh.material;
  if (Array.isArray(material)) {
    for (const entry of material) {
      entry.dispose();
    }
  } else {
    material.dispose();
  }
  mesh.removeFromParent();
}

function terrainFor(type: string, seed: string): Terrain {
  const config =
    TerrainConfigs.find((entry) => entry.key === type) ?? TerrainConfigs[0];
  if (!config) {
    throw new Error("No terrain configs");
  }
  return GenerateTerrain(config.value(seed));
}

function cellTables(terrain: Terrain): {
  heights: Float32Array;
  colors: Float32Array;
} {
  const count = terrain.size.width * terrain.size.height;
  const heights = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  for (const cell of terrain.cells) {
    const index = cell.position.y * terrain.size.width + cell.position.x;
    heights[index] = cell.height;
    const [red, green, blue] = ColorToRgb(cell.color);
    colors[index * 3] = red;
    colors[index * 3 + 1] = green;
    colors[index * 3 + 2] = blue;
  }
  return { heights, colors };
}

function copyColors(target: Float32Array, source: Float32Array, cell: number) {
  const offset = cell * 3;
  target[offset] = source[offset] ?? 0;
  target[offset + 1] = source[offset + 1] ?? 0;
  target[offset + 2] = source[offset + 2] ?? 0;
}

function addVertex(
  positions: Float32Array,
  colors: Float32Array,
  cursor: number,
  x: number,
  y: number,
  z: number,
  red: number,
  green: number,
  blue: number,
): number {
  const offset = cursor * 3;
  positions[offset] = x;
  positions[offset + 1] = y;
  positions[offset + 2] = z;
  colors[offset] = red;
  colors[offset + 1] = green;
  colors[offset + 2] = blue;
  return cursor + 1;
}

function addQuad(
  positions: Float32Array,
  colors: Float32Array,
  cursor: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
  dx: number,
  dy: number,
  dz: number,
  red: number,
  green: number,
  blue: number,
): number {
  let next = cursor;
  next = addVertex(positions, colors, next, ax, ay, az, red, green, blue);
  next = addVertex(positions, colors, next, bx, by, bz, red, green, blue);
  next = addVertex(positions, colors, next, cx, cy, cz, red, green, blue);
  next = addVertex(positions, colors, next, ax, ay, az, red, green, blue);
  next = addVertex(positions, colors, next, cx, cy, cz, red, green, blue);
  next = addVertex(positions, colors, next, dx, dy, dz, red, green, blue);
  return next;
}

function neighborLevel(
  terrain: Terrain,
  x: number,
  y: number,
  amplitudes: Float32Array,
): number {
  const cell = GetCell(terrain, { x, y });
  if (!cell) {
    return 0;
  }
  if (cell.height !== 0) {
    return cell.height;
  }
  return -(amplitudes[y * terrain.size.width + x] ?? 0);
}

function terracedGeometry(
  terrain: Terrain,
  amplitudes: Float32Array,
): BufferGeometry {
  const { width, height } = terrain.size;
  const cellColors = new Float32Array(width * height * 3);

  for (const cell of terrain.cells) {
    const index = cell.position.y * width + cell.position.x;
    const [red, green, blue] = ColorToRgb(cell.color);
    cellColors[index * 3] = red;
    cellColors[index * 3 + 1] = green;
    cellColors[index * 3 + 2] = blue;
  }

  const maxVertices = width * height * 30;
  const positions = new Float32Array(maxVertices * 3);
  const colors = new Float32Array(maxVertices * 3);
  let cursor = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const level = GetCell(terrain, { x, y })?.height ?? 0;
      if (level === 0) {
        continue;
      }
      const colorIndex = (y * width + x) * 3;
      const red = cellColors[colorIndex] ?? 0;
      const green = cellColors[colorIndex + 1] ?? 0;
      const blue = cellColors[colorIndex + 2] ?? 0;

      cursor = addQuad(
        positions,
        colors,
        cursor,
        x,
        level,
        y,
        x,
        level,
        y + 1,
        x + 1,
        level,
        y + 1,
        x + 1,
        level,
        y,
        red,
        green,
        blue,
      );

      const east = neighborLevel(terrain, x + 1, y, amplitudes);
      if (level > east) {
        cursor = addQuad(
          positions,
          colors,
          cursor,
          x + 1,
          east,
          y,
          x + 1,
          level,
          y,
          x + 1,
          level,
          y + 1,
          x + 1,
          east,
          y + 1,
          red,
          green,
          blue,
        );
      }

      const west = neighborLevel(terrain, x - 1, y, amplitudes);
      if (level > west) {
        cursor = addQuad(
          positions,
          colors,
          cursor,
          x,
          west,
          y + 1,
          x,
          level,
          y + 1,
          x,
          level,
          y,
          x,
          west,
          y,
          red,
          green,
          blue,
        );
      }

      const south = neighborLevel(terrain, x, y + 1, amplitudes);
      if (level > south) {
        cursor = addQuad(
          positions,
          colors,
          cursor,
          x,
          south,
          y + 1,
          x + 1,
          south,
          y + 1,
          x + 1,
          level,
          y + 1,
          x,
          level,
          y + 1,
          red,
          green,
          blue,
        );
      }

      const north = neighborLevel(terrain, x, y - 1, amplitudes);
      if (level > north) {
        cursor = addQuad(
          positions,
          colors,
          cursor,
          x + 1,
          north,
          y,
          x,
          north,
          y,
          x,
          level,
          y,
          x + 1,
          level,
          y,
          red,
          green,
          blue,
        );
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(positions.slice(0, cursor * 3), 3),
  );
  geometry.setAttribute(
    "color",
    new Float32BufferAttribute(colors.slice(0, cursor * 3), 3),
  );
  geometry.computeVertexNormals();
  geometry.translate(-width / 2, 0, -height / 2);
  geometry.computeBoundingBox();
  return geometry;
}

function edgeSkirtGeometry(width: number, height: number): BufferGeometry {
  const [edgeRed, edgeGreen, edgeBlue] = ColorToRgb(MapEdgeColor);
  const edgeBottom = -MapEdgeDrop;
  const positions = new Float32Array(24 * 3);
  const colors = new Float32Array(24 * 3);
  let cursor = 0;
  cursor = addQuad(
    positions,
    colors,
    cursor,
    0,
    edgeBottom,
    height,
    0,
    0,
    height,
    0,
    0,
    0,
    0,
    edgeBottom,
    0,
    edgeRed,
    edgeGreen,
    edgeBlue,
  );
  cursor = addQuad(
    positions,
    colors,
    cursor,
    width,
    edgeBottom,
    0,
    width,
    0,
    0,
    width,
    0,
    height,
    width,
    edgeBottom,
    height,
    edgeRed,
    edgeGreen,
    edgeBlue,
  );
  cursor = addQuad(
    positions,
    colors,
    cursor,
    0,
    edgeBottom,
    height,
    width,
    edgeBottom,
    height,
    width,
    0,
    height,
    0,
    0,
    height,
    edgeRed,
    edgeGreen,
    edgeBlue,
  );
  cursor = addQuad(
    positions,
    colors,
    cursor,
    width,
    edgeBottom,
    0,
    0,
    edgeBottom,
    0,
    0,
    0,
    0,
    width,
    0,
    0,
    edgeRed,
    edgeGreen,
    edgeBlue,
  );

  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(positions.slice(0, cursor * 3), 3),
  );
  geometry.setAttribute(
    "color",
    new Float32BufferAttribute(colors.slice(0, cursor * 3), 3),
  );
  geometry.computeVertexNormals();
  geometry.translate(-width / 2, 0, -height / 2);
  return geometry;
}

function waterKind(
  terrain: Terrain,
  x: number,
  y: number,
): "out" | "water" | "land" {
  const cell = GetCell(terrain, { x, y });
  if (!cell) {
    return "out";
  }
  return cell.height === 0 ? "water" : "land";
}

function addWaterQuad(
  positions: number[],
  colors: number[],
  normals: number[],
  bindingVertex: number[],
  bindingCell: number[],
  bindingAbove: number[],
  corners: readonly [WaterCorner, WaterCorner, WaterCorner, WaterCorner],
  red: number,
  green: number,
  blue: number,
  nx: number,
  ny: number,
  nz: number,
) {
  for (const cornerIndex of [0, 1, 2, 0, 2, 3]) {
    const corner = corners[cornerIndex];
    const vertex = positions.length / 3;
    positions.push(corner.x, corner.y, corner.z);
    colors.push(red, green, blue);
    normals.push(nx, ny, nz);
    if (corner.cell !== null) {
      bindingVertex.push(vertex);
      bindingCell.push(corner.cell);
      bindingAbove.push(corner.above ? 1 : 0);
    }
  }
}

function createWaterSurface(terrain: Terrain): WaterSurface {
  const { width, height } = terrain.size;
  const positions: number[] = [];
  const colors: number[] = [];
  const normals: number[] = [];
  const bindingVertex: number[] = [];
  const bindingCell: number[] = [];
  const bindingAbove: number[] = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      const cell = terrain.cells[index];
      if (cell?.height !== 0) {
        continue;
      }
      const [red, green, blue] = ColorToRgb(cell.color);
      addWaterQuad(
        positions,
        colors,
        normals,
        bindingVertex,
        bindingCell,
        bindingAbove,
        [
          { x, y: 0, z: y, cell: index },
          { x, y: 0, z: y + 1, cell: index },
          { x: x + 1, y: 0, z: y + 1, cell: index },
          { x: x + 1, y: 0, z: y, cell: index },
        ],
        red,
        green,
        blue,
        0,
        1,
        0,
      );

      const east = waterKind(terrain, x + 1, y);
      if (east === "water") {
        addWaterQuad(
          positions,
          colors,
          normals,
          bindingVertex,
          bindingCell,
          bindingAbove,
          [
            { x: x + 1, y: 0, z: y, cell: index },
            { x: x + 1, y: 0, z: y, cell: index + 1 },
            { x: x + 1, y: 0, z: y + 1, cell: index + 1 },
            { x: x + 1, y: 0, z: y + 1, cell: index },
          ],
          red,
          green,
          blue,
          1,
          0,
          0,
        );
      } else if (east === "out") {
        addWaterQuad(
          positions,
          colors,
          normals,
          bindingVertex,
          bindingCell,
          bindingAbove,
          [
            { x: x + 1, y: 0, z: y, cell: null },
            { x: x + 1, y: 0, z: y, cell: index, above: true },
            { x: x + 1, y: 0, z: y + 1, cell: index, above: true },
            { x: x + 1, y: 0, z: y + 1, cell: null },
          ],
          red,
          green,
          blue,
          1,
          0,
          0,
        );
      }

      const south = waterKind(terrain, x, y + 1);
      if (south === "water") {
        addWaterQuad(
          positions,
          colors,
          normals,
          bindingVertex,
          bindingCell,
          bindingAbove,
          [
            { x, y: 0, z: y + 1, cell: index },
            { x: x + 1, y: 0, z: y + 1, cell: index },
            { x: x + 1, y: 0, z: y + 1, cell: index + width },
            { x, y: 0, z: y + 1, cell: index + width },
          ],
          red,
          green,
          blue,
          0,
          0,
          1,
        );
      } else if (south === "out") {
        addWaterQuad(
          positions,
          colors,
          normals,
          bindingVertex,
          bindingCell,
          bindingAbove,
          [
            { x, y: 0, z: y + 1, cell: null },
            { x: x + 1, y: 0, z: y + 1, cell: null },
            { x: x + 1, y: 0, z: y + 1, cell: index, above: true },
            { x, y: 0, z: y + 1, cell: index, above: true },
          ],
          red,
          green,
          blue,
          0,
          0,
          1,
        );
      }

      if (waterKind(terrain, x - 1, y) === "out") {
        addWaterQuad(
          positions,
          colors,
          normals,
          bindingVertex,
          bindingCell,
          bindingAbove,
          [
            { x, y: 0, z: y + 1, cell: null },
            { x, y: 0, z: y + 1, cell: index, above: true },
            { x, y: 0, z: y, cell: index, above: true },
            { x, y: 0, z: y, cell: null },
          ],
          red,
          green,
          blue,
          -1,
          0,
          0,
        );
      }

      if (waterKind(terrain, x, y - 1) === "out") {
        addWaterQuad(
          positions,
          colors,
          normals,
          bindingVertex,
          bindingCell,
          bindingAbove,
          [
            { x: x + 1, y: 0, z: y, cell: null },
            { x, y: 0, z: y, cell: null },
            { x, y: 0, z: y, cell: index, above: true },
            { x: x + 1, y: 0, z: y, cell: index, above: true },
          ],
          red,
          green,
          blue,
          0,
          0,
          -1,
        );
      }
    }
  }

  const geometry = new BufferGeometry();
  const attribute = new Float32BufferAttribute(positions, 3);
  if (positions.length > 0) {
    attribute.setUsage(DynamicDrawUsage);
    geometry.setAttribute("position", attribute);
    geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
    geometry.translate(-width / 2, 0, -height / 2);
    geometry.computeBoundingSphere();
  }

  return {
    geometry,
    positions: attribute.array as Float32Array,
    attribute,
    bindingVertex: Uint32Array.from(bindingVertex),
    bindingCell: Uint32Array.from(bindingCell),
    bindingAbove: Uint8Array.from(bindingAbove),
  };
}

function applyWater(playback: WaterPlayback, timeMs: number) {
  const { surface, waves } = playback;
  const count = surface.bindingVertex.length;
  if (count === 0) {
    return;
  }

  const cycle = (timeMs % WaveLoopMs) / WaveLoopMs;
  const scaled = cycle * waves.frameCount;
  const frameA = Math.floor(scaled) % waves.frameCount;
  const blend = scaled - Math.floor(scaled);
  const frameB = (frameA + 1) % waves.frameCount;
  const baseA = frameA * waves.cellCount;
  const baseB = frameB * waves.cellCount;
  const inverse = 1 - blend;
  const { positions, bindingVertex, bindingCell, bindingAbove } = surface;

  for (let i = 0; i < count; i++) {
    const cell = bindingCell[i];
    const height =
      waves.frames[baseA + cell] * inverse + waves.frames[baseB + cell] * blend;
    positions[bindingVertex[i] * 3 + 1] =
      bindingAbove[i] === 1 ? Math.max(0, height) : height;
  }
  surface.attribute.needsUpdate = true;
}

function addLatticeCorner(
  positions: number[],
  colors: number[],
  bindingVertex: number[],
  bindingCell: number[],
  bindingLocalY: number[],
  x: number,
  localY: number,
  z: number,
  cell: number,
) {
  const vertex = positions.length / 3;
  positions.push(x, localY, z);
  colors.push(0, 0, 0);
  bindingVertex.push(vertex);
  bindingCell.push(cell);
  bindingLocalY.push(localY);
}

function addLatticeQuad(
  positions: number[],
  colors: number[],
  bindingVertex: number[],
  bindingCell: number[],
  bindingLocalY: number[],
  corners: readonly [
    readonly [number, number, number],
    readonly [number, number, number],
    readonly [number, number, number],
    readonly [number, number, number],
  ],
  cell: number,
) {
  for (const cornerIndex of [0, 1, 2, 0, 2, 3] as const) {
    const [x, localY, z] = corners[cornerIndex];
    addLatticeCorner(
      positions,
      colors,
      bindingVertex,
      bindingCell,
      bindingLocalY,
      x,
      localY,
      z,
      cell,
    );
  }
}

function createLandLattice(width: number, depth: number): LandLattice {
  const positions: number[] = [];
  const colors: number[] = [];
  const bindingVertex: number[] = [];
  const bindingCell: number[] = [];
  const bindingLocalY: number[] = [];
  const inset = LatticeInset;

  for (let z = 0; z < depth; z++) {
    for (let x = 0; x < width; x++) {
      const cell = z * width + x;
      const x0 = x + inset;
      const x1 = x + 1 - inset;
      const z0 = z + inset;
      const z1 = z + 1 - inset;

      addLatticeQuad(
        positions,
        colors,
        bindingVertex,
        bindingCell,
        bindingLocalY,
        [
          [x0, 1, z0],
          [x0, 1, z1],
          [x1, 1, z1],
          [x1, 1, z0],
        ],
        cell,
      );
      addLatticeQuad(
        positions,
        colors,
        bindingVertex,
        bindingCell,
        bindingLocalY,
        [
          [x1, 0, z0],
          [x1, 1, z0],
          [x1, 1, z1],
          [x1, 0, z1],
        ],
        cell,
      );
      addLatticeQuad(
        positions,
        colors,
        bindingVertex,
        bindingCell,
        bindingLocalY,
        [
          [x0, 0, z1],
          [x0, 1, z1],
          [x0, 1, z0],
          [x0, 0, z0],
        ],
        cell,
      );
      addLatticeQuad(
        positions,
        colors,
        bindingVertex,
        bindingCell,
        bindingLocalY,
        [
          [x0, 0, z1],
          [x1, 0, z1],
          [x1, 1, z1],
          [x0, 1, z1],
        ],
        cell,
      );
      addLatticeQuad(
        positions,
        colors,
        bindingVertex,
        bindingCell,
        bindingLocalY,
        [
          [x1, 0, z0],
          [x0, 0, z0],
          [x0, 1, z0],
          [x1, 1, z0],
        ],
        cell,
      );
    }
  }

  const geometry = new BufferGeometry();
  const positionAttr = new Float32BufferAttribute(positions, 3);
  const colorAttr = new Float32BufferAttribute(colors, 3);
  positionAttr.setUsage(DynamicDrawUsage);
  colorAttr.setUsage(DynamicDrawUsage);
  geometry.setAttribute("position", positionAttr);
  geometry.setAttribute("color", colorAttr);
  geometry.translate(-width / 2, 0, -depth / 2);
  geometry.computeVertexNormals();

  return {
    geometry,
    positions: positionAttr.array as Float32Array,
    colors: colorAttr.array as Float32Array,
    positionAttr,
    colorAttr,
    bindingVertex: Uint32Array.from(bindingVertex),
    bindingCell: Uint32Array.from(bindingCell),
    bindingLocalY: Float32Array.from(bindingLocalY),
    width,
    depth,
  };
}

function applyLand(
  lattice: LandLattice,
  heights: Float32Array,
  colors: Float32Array,
) {
  const {
    positions,
    colors: vertColors,
    bindingVertex,
    bindingCell,
    bindingLocalY,
  } = lattice;
  for (let i = 0; i < bindingVertex.length; i++) {
    const cell = bindingCell[i] ?? 0;
    const vertex = bindingVertex[i] ?? 0;
    const height = heights[cell] ?? 0;
    positions[vertex * 3 + 1] = (bindingLocalY[i] ?? 0) * height;
    const colorOffset = cell * 3;
    const vertOffset = vertex * 3;
    vertColors[vertOffset] = colors[colorOffset] ?? 0;
    vertColors[vertOffset + 1] = colors[colorOffset + 1] ?? 0;
    vertColors[vertOffset + 2] = colors[colorOffset + 2] ?? 0;
  }
  lattice.positionAttr.needsUpdate = true;
  lattice.colorAttr.needsUpdate = true;
}

function easeOutBounce(t: number): number {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (t < 1 / d1) {
    return n1 * t * t;
  }
  if (t < 2 / d1) {
    const u = t - 1.5 / d1;
    return n1 * u * u + 0.75;
  }
  if (t < 2.5 / d1) {
    const u = t - 2.25 / d1;
    return n1 * u * u + 0.9375;
  }
  const u = t - 2.625 / d1;
  return n1 * u * u + 0.984375;
}

function easeInBounce(t: number): number {
  return 1 - easeOutBounce(1 - t);
}

function stepReroll(anim: RerollAnim, now: number): boolean {
  const elapsed = (now - anim.start) / 1000;
  const half = anim.duration * 0.5;
  const cellCount = anim.fromHeights.length;
  let done = true;

  for (let i = 0; i < cellCount; i++) {
    const local = elapsed - (anim.delays[i] ?? 0);
    const fromHeight = anim.fromHeights[i] ?? 0;
    const toHeight = anim.toHeights[i] ?? 0;

    if (local < 0) {
      anim.displayHeights[i] = fromHeight;
      copyColors(anim.displayColors, anim.fromColors, i);
      done = false;
      continue;
    }

    if (local >= anim.duration) {
      anim.displayHeights[i] = toHeight;
      copyColors(anim.displayColors, anim.toColors, i);
      continue;
    }

    done = false;
    if (local < half) {
      const u = local / half;
      anim.displayHeights[i] = fromHeight * (1 - easeInBounce(u));
      copyColors(anim.displayColors, anim.fromColors, i);
    } else {
      anim.switched[i] = 1;
      const u = (local - half) / half;
      anim.displayHeights[i] = toHeight * easeOutBounce(u);
      copyColors(anim.displayColors, anim.toColors, i);
    }
  }

  return done;
}

function boundsFor(landGeometry: BufferGeometry, flock: Flock): Bounds {
  const box = landGeometry.boundingBox;
  if (!box) {
    throw new Error("Terrain mesh has no bounds");
  }
  const center = box.getCenter(new Vector3());
  const size = box.getSize(new Vector3());
  const bottom = Math.min(box.min.y, -MapEdgeDrop);
  const ceiling = flock.size.height;
  center.y = (bottom + ceiling) / 2;
  size.y = Math.max(size.y, ceiling - bottom);
  return { center, size };
}

function prepareWorld(seed: string): WorldBundle {
  const terrain = terrainFor(DefaultType, seed);
  const waves = CreateWaterWaves(terrain, seed);
  const landGeometry = terracedGeometry(terrain, waves.amplitudes);
  const { heights, colors } = cellTables(terrain);
  const water = createWaterSurface(terrain);
  const flock = flockFor(terrain, seed);
  return {
    seed,
    terrain,
    waves,
    landGeometry,
    heights,
    colors,
    water,
    flock,
    bounds: boundsFor(landGeometry, flock),
  };
}

function syncDirection(azimuth: number, polar: number) {
  const sinPolar = Math.sin(polar);
  Direction.set(
    sinPolar * Math.sin(azimuth),
    Math.cos(polar),
    sinPolar * Math.cos(azimuth),
  );
}

function orbitDistance(camera: PerspectiveCamera, bounds: Bounds): number {
  const radius =
    0.5 * Math.hypot(bounds.size.x, bounds.size.y, bounds.size.z);
  const verticalFov = (camera.fov * Math.PI) / 180;
  const horizontalFov =
    2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect);
  const half = Math.min(verticalFov / 2, horizontalFov / 2);
  return (radius / Math.sin(Math.max(half, 1e-4))) * OrbitFit;
}

function placeCamera(
  camera: PerspectiveCamera,
  bounds: Bounds,
  distance: number,
) {
  camera.position.copy(bounds.center).addScaledVector(Direction, distance);
  camera.near = Math.max(0.1, distance / 100);
  camera.far = distance * 4;
  camera.lookAt(bounds.center);
  camera.updateProjectionMatrix();
}

function nextTerrainSeed(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `terrain-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function scheduleIdle(work: () => void): number {
  if (typeof requestIdleCallback === "function") {
    return requestIdleCallback(() => work(), { timeout: 1500 });
  }
  return window.setTimeout(work, 0);
}

function cancelIdle(handle: number) {
  if (typeof cancelIdleCallback === "function") {
    cancelIdleCallback(handle);
    return;
  }
  window.clearTimeout(handle);
}

export default function TerrainScene() {
  const [busy, setBusy] = useState(false);
  const mountRef = useRef<HTMLDivElement>(null);
  const rerollRef = useRef<() => void>(() => {});

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) {
      return;
    }

    const renderer = new WebGLRenderer({ antialias: true });
    renderer.setClearColor(0x111111, 1);
    const canvas = renderer.domElement;
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "none";

    const scene = new Scene();
    const camera = new PerspectiveCamera(40, 1, 0.1, 2000);
    scene.add(new AmbientLight(0xffffff, 0.55));
    const sun = new DirectionalLight(0xffffff, 1.4);
    sun.position.set(0.6, 1, 0.45);
    scene.add(sun);
    const fill = new DirectionalLight(0xffffff, 0.3);
    fill.position.set(-0.5, 0.4, -0.2);
    scene.add(fill);

    const landMaterial = new MeshLambertMaterial({ vertexColors: true });
    const landMeshes = [
      new Mesh(new BufferGeometry(), landMaterial),
      new Mesh(new BufferGeometry(), landMaterial),
    ] as const;
    landMeshes[0].frustumCulled = false;
    landMeshes[1].frustumCulled = false;
    landMeshes[0].visible = true;
    landMeshes[1].visible = false;
    scene.add(landMeshes[0], landMeshes[1]);

    const latticeMaterial = new MeshLambertMaterial({
      vertexColors: true,
      side: DoubleSide,
    });
    const latticeMesh = new Mesh(new BufferGeometry(), latticeMaterial);
    latticeMesh.visible = false;
    scene.add(latticeMesh);

    const edgeMaterial = new MeshLambertMaterial({ vertexColors: true });
    const edgeMesh = new Mesh(new BufferGeometry(), edgeMaterial);
    scene.add(edgeMesh);

    const waterMaterial = new MeshLambertMaterial({
      vertexColors: true,
      side: DoubleSide,
    });
    const waterMeshes = [
      new Mesh(new BufferGeometry(), waterMaterial),
      new Mesh(new BufferGeometry(), waterMaterial),
    ] as const;
    waterMeshes[0].frustumCulled = false;
    waterMeshes[1].frustumCulled = false;
    waterMeshes[0].visible = true;
    waterMeshes[1].visible = false;
    scene.add(waterMeshes[0], waterMeshes[1]);
    mount.appendChild(canvas);

    const warmTarget = new WebGLRenderTarget(1, 1);
    let activeSlot = 0;
    const pendingDispose: BufferGeometry[] = [];
    const retainedBundles: WorldBundle[] = [];
    let disposeTimer = 0;
    let releaseIdle = 0;
    let precomputeTimer = 0;
    let precomputeIdle = 0;

    const syncWarmTarget = () => {
      const width = Math.max(1, renderer.domElement.width);
      const height = Math.max(1, renderer.domElement.height);
      if (warmTarget.width !== width || warmTarget.height !== height) {
        warmTarget.setSize(width, height);
      }
    };

    let playback: WaterPlayback | null = null;
    let flock: Flock | null = null;
    let birds: InstancedMesh | null = null;
    let current: WorldBundle | null = null;
    let nextWorld: WorldBundle | null = null;
    let lattice: LandLattice | null = null;
    let reroll: RerollAnim | null = null;
    let bounds: Bounds | null = null;
    let distance = 1;
    let disposed = false;
    let lockedFrame: Bounds | null = null;
    let birdFade: {
      phase: "idle" | "out" | "in";
      opacity: number;
      nextFlock: Flock | null;
    } = {
      phase: "idle",
      opacity: 1,
      nextFlock: null,
    };

    const orbit = {
      azimuth: Math.atan2(ViewDirection.x, ViewDirection.z),
      polar: Math.acos(Math.min(1, Math.max(-1, ViewDirection.y))),
    };
    syncDirection(orbit.azimuth, orbit.polar);

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const render = () => {
      renderer.render(scene, camera);
    };

    const frameCamera = (nextBounds: Bounds) => {
      if (!lockedFrame) {
        lockedFrame = {
          center: nextBounds.center.clone(),
          size: nextBounds.size.clone(),
        };
      }
      bounds = lockedFrame;
      distance = orbitDistance(camera, lockedFrame);
      placeCamera(camera, lockedFrame, distance);
      render();
    };

    const attachBirds = (nextFlock: Flock, opacity = 1) => {
      if (!EnableBirds) {
        flock = null;
        return;
      }
      if (birds) {
        disposeBirds(birds);
      }
      flock = nextFlock;
      birds = createBirds(nextFlock);
      setBirdOpacity(birds, opacity);
      writeBirds(birds, nextFlock);
      scene.add(birds);
    };

    let edgeSize = { width: 0, depth: 0 };
    const ensureEdgeSkirt = (width: number, depth: number) => {
      if (edgeSize.width === width && edgeSize.depth === depth) {
        return;
      }
      const previous = edgeMesh.geometry;
      edgeMesh.geometry = edgeSkirtGeometry(width, depth);
      previous.dispose();
      edgeSize = { width, depth };
    };

    const cancelRetainedRelease = () => {
      if (releaseIdle) {
        cancelIdle(releaseIdle);
        releaseIdle = 0;
      }
    };

    const releaseRetainedGradually = () => {
      releaseIdle = 0;
      if (disposed) {
        retainedBundles.length = 0;
        return;
      }
      if (retainedBundles.length === 0) {
        return;
      }
      retainedBundles.shift();
      if (retainedBundles.length === 0) {
        return;
      }
      releaseIdle = scheduleIdle(() => {
        releaseRetainedGradually();
      });
    };

    const flushDeferredDispose = () => {
      if (disposeTimer) {
        window.clearTimeout(disposeTimer);
        disposeTimer = 0;
      }
      cancelRetainedRelease();
      for (const geometry of pendingDispose.splice(0)) {
        geometry.dispose();
      }
      retainedBundles.length = 0;
    };

    const scheduleRetire = () => {
      if (disposeTimer) {
        return;
      }
      disposeTimer = window.setTimeout(() => {
        disposeTimer = 0;
        if (disposed) {
          flushDeferredDispose();
          return;
        }
        for (const entry of pendingDispose.splice(0)) {
          entry.dispose();
        }
        cancelRetainedRelease();
        releaseRetainedGradually();
      }, DisposeDelayMs);
    };

    const deferDispose = (geometry: BufferGeometry | null | undefined) => {
      if (!geometry || geometry.getAttribute("position") == null) {
        geometry?.dispose();
        return;
      }
      pendingDispose.push(geometry);
      scheduleRetire();
    };

    const retainBundle = (world: WorldBundle | null | undefined) => {
      if (!world) {
        return;
      }
      retainedBundles.push(world);
      scheduleRetire();
    };

    const assignStandby = (world: WorldBundle) => {
      const slot = 1 - activeSlot;
      const land = landMeshes[slot];
      const water = waterMeshes[slot];
      if (land.geometry !== world.landGeometry) {
        const previous = land.geometry;
        land.geometry = world.landGeometry;
        if (previous.getAttribute("position")) {
          deferDispose(previous);
        } else {
          previous.dispose();
        }
      }
      if (water.geometry !== world.water.geometry) {
        const previous = water.geometry;
        water.geometry = world.water.geometry;
        if (previous.getAttribute("position")) {
          deferDispose(previous);
        } else {
          previous.dispose();
        }
      }
      return slot;
    };

    const warmStandby = (world: WorldBundle) => {
      if (disposed) {
        return;
      }
      syncWarmTarget();
      const slot = assignStandby(world);
      const land = landMeshes[slot];
      const water = waterMeshes[slot];
      const landVisible = land.visible;
      const waterVisible = water.visible;
      const activeLandVisible = landMeshes[activeSlot].visible;
      const activeWaterVisible = waterMeshes[activeSlot].visible;
      // Isolate standby so the warm pass uploads only the next buffers.
      landMeshes[activeSlot].visible = false;
      waterMeshes[activeSlot].visible = false;
      land.visible = true;
      water.visible = true;
      const previousTarget = renderer.getRenderTarget();
      renderer.setRenderTarget(warmTarget);
      renderer.render(scene, camera);
      renderer.setRenderTarget(previousTarget);
      land.visible = landVisible;
      water.visible = waterVisible;
      landMeshes[activeSlot].visible = activeLandVisible;
      waterMeshes[activeSlot].visible = activeWaterVisible;
    };

    const commitWorld = (world: WorldBundle, initial = false) => {
      ensureEdgeSkirt(world.terrain.size.width, world.terrain.size.height);
      latticeMesh.visible = false;

      if (initial || !current) {
        activeSlot = 0;
        landMeshes[0].geometry = world.landGeometry;
        waterMeshes[0].geometry = world.water.geometry;
        landMeshes[0].visible = true;
        waterMeshes[0].visible = true;
        landMeshes[1].visible = false;
        waterMeshes[1].visible = false;
        playback = { surface: world.water, waves: world.waves };
        applyWater(playback, performance.now());
        current = world;
        frameCamera(world.bounds);
        return;
      }

      const previousWorld = current;
      const nextSlot = assignStandby(world);
      const prevSlot = activeSlot;
      const prevLand = landMeshes[prevSlot];
      const prevWater = waterMeshes[prevSlot];
      const oldLand = prevLand.geometry;
      const oldWater = prevWater.geometry;

      landMeshes[nextSlot].visible = true;
      waterMeshes[nextSlot].visible = true;
      prevLand.visible = false;
      prevWater.visible = false;

      // Keep old GPU buffers on the hidden mesh until retire; only detach then.
      // Still queue dispose + retain the JS bundle so GC doesn't spike next frame.
      if (oldLand !== world.landGeometry) {
        prevLand.geometry = new BufferGeometry();
        deferDispose(oldLand);
      }
      if (oldWater !== world.water.geometry) {
        prevWater.geometry = new BufferGeometry();
        deferDispose(oldWater);
      }
      retainBundle(previousWorld);

      activeSlot = nextSlot;
      playback = { surface: world.water, waves: world.waves };
      applyWater(playback, performance.now());
      current = world;
      if (!lockedFrame) {
        frameCamera(world.bounds);
      } else {
        bounds = lockedFrame;
      }
    };

    const cancelPrecompute = () => {
      if (precomputeTimer) {
        window.clearTimeout(precomputeTimer);
        precomputeTimer = 0;
      }
      if (precomputeIdle) {
        cancelIdle(precomputeIdle);
        precomputeIdle = 0;
      }
    };

    const queuePrecompute = () => {
      if (disposed || precomputeTimer || precomputeIdle || nextWorld || reroll) {
        return;
      }
      precomputeTimer = window.setTimeout(() => {
        precomputeTimer = 0;
        if (disposed || nextWorld || reroll) {
          return;
        }
        precomputeIdle = scheduleIdle(() => {
          precomputeIdle = 0;
          if (disposed || nextWorld || reroll) {
            return;
          }
          const world = prepareWorld(nextTerrainSeed());
          nextWorld = world;
          warmStandby(world);
        });
      }, PrecomputeDelayMs);
    };

    const ensureLattice = (width: number, depth: number) => {
      if (lattice && lattice.width === width && lattice.depth === depth) {
        return lattice;
      }
      if (lattice) {
        deferDispose(lattice.geometry);
      }
      lattice = createLandLattice(width, depth);
      const previous = latticeMesh.geometry;
      latticeMesh.geometry = lattice.geometry;
      if (previous !== lattice.geometry) {
        if (previous.getAttribute("position")) {
          deferDispose(previous);
        } else {
          previous.dispose();
        }
      }
      return lattice;
    };

    const finishReroll = (anim: RerollAnim) => {
      reroll = null;
      commitWorld(anim.next);
      if (birdFade.phase === "idle") {
        if (!disposed) {
          setBusy(false);
        }
        queuePrecompute();
      }
    };

    const startReroll = () => {
      if (disposed || reroll || !current || birdFade.phase !== "idle") {
        return;
      }
      cancelPrecompute();
      const upcoming = nextWorld ?? prepareWorld(nextTerrainSeed());
      nextWorld = null;

      if (!EnableRerollAnim) {
        commitWorld(upcoming);
        if (EnableBirds) {
          attachBirds(upcoming.flock, 1);
        }
        queuePrecompute();
        return;
      }

      if (!disposed) {
        setBusy(true);
      }

      const { width, height } = current.terrain.size;
      const land = ensureLattice(width, height);
      applyLand(land, current.heights, current.colors);
      landMeshes[activeSlot].visible = false;
      waterMeshes[activeSlot].visible = false;
      latticeMesh.visible = true;

      const standby = assignStandby(upcoming);
      landMeshes[standby].visible = false;
      waterMeshes[standby].visible = true;
      playback = { surface: upcoming.water, waves: upcoming.waves };
      applyWater(playback, performance.now());

      if (EnableBirds) {
        birdFade = {
          phase: "out",
          opacity: 1,
          nextFlock: upcoming.flock,
        };
      }

      const cellCount = current.heights.length;
      const delays = new Float32Array(cellCount);
      for (let i = 0; i < cellCount; i++) {
        delays[i] = Math.random() * RerollStagger;
      }

      reroll = {
        fromHeights: current.heights,
        toHeights: upcoming.heights,
        fromColors: current.colors,
        toColors: upcoming.colors,
        delays,
        displayHeights: new Float32Array(current.heights),
        displayColors: new Float32Array(current.colors),
        switched: new Uint8Array(cellCount),
        start: performance.now(),
        duration: RerollDuration,
        next: upcoming,
      };
    };

    rerollRef.current = startReroll;

    let animation = 0;
    let last = performance.now();
    const tick = (time: number) => {
      animation = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;

      if (!dragging && bounds) {
        orbit.azimuth += OrbitSpin * dt;
        syncDirection(orbit.azimuth, orbit.polar);
        placeCamera(camera, bounds, distance);
      }

      if (playback) {
        applyWater(playback, time);
      }

      if (reroll && lattice) {
        const done = stepReroll(reroll, time);
        applyLand(lattice, reroll.displayHeights, reroll.displayColors);
        if (done) {
          finishReroll(reroll);
        }
      }

      if (EnableBirds && birdFade.phase === "out") {
        birdFade.opacity = Math.max(
          0,
          birdFade.opacity - dt / BirdFadeDuration,
        );
        setBirdOpacity(birds, birdFade.opacity);
        if (birdFade.opacity <= 0 && birdFade.nextFlock) {
          attachBirds(birdFade.nextFlock, 0);
          birdFade.nextFlock = null;
          birdFade.phase = "in";
          birdFade.opacity = 0;
        }
      } else if (EnableBirds && birdFade.phase === "in") {
        birdFade.opacity = Math.min(
          1,
          birdFade.opacity + dt / BirdFadeDuration,
        );
        setBirdOpacity(birds, birdFade.opacity);
        if (birdFade.opacity >= 1) {
          birdFade.phase = "idle";
          birdFade.opacity = 1;
          if (!reroll) {
            if (!disposed) {
              setBusy(false);
            }
            queuePrecompute();
          }
        }
      }

      if (EnableBirds && flock && birds) {
        StepFlock(flock, dt);
        writeBirds(birds, flock);
      }

      render();
    };
    animation = requestAnimationFrame(tick);

    const resize = () => {
      const width = mount.clientWidth;
      const height = mount.clientHeight;
      renderer.setPixelRatio(window.devicePixelRatio);
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
      syncWarmTarget();
      if (bounds) {
        distance = orbitDistance(camera, bounds);
        placeCamera(camera, bounds, distance);
      }
      render();
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) {
        return;
      }
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // Capture is only available for an active pointer.
      }
      canvas.style.cursor = "grabbing";
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging || !bounds) {
        return;
      }
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      if (dx === 0 && dy === 0) {
        return;
      }
      const span = Math.max(canvas.clientHeight, 1);
      orbit.azimuth -= (2 * Math.PI * dx) / span;
      orbit.polar = Math.min(
        MaxPolar,
        Math.max(MinPolar, orbit.polar - (2 * Math.PI * dy) / span),
      );
      syncDirection(orbit.azimuth, orbit.polar);
      placeCamera(camera, bounds, distance);
      render();
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!dragging) {
        return;
      }
      dragging = false;
      canvas.style.cursor = "grab";
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);

    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    const initial = prepareWorld(DefaultSeed);
    commitWorld(initial, true);
    attachBirds(initial.flock, 1);
    queuePrecompute();

    return () => {
      disposed = true;
      cancelAnimationFrame(animation);
      cancelPrecompute();
      cancelRetainedRelease();
      flushDeferredDispose();
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      rerollRef.current = () => {};
      if (birds) {
        disposeBirds(birds);
      }
      const geometries = new Set<BufferGeometry>([
        landMeshes[0].geometry,
        landMeshes[1].geometry,
        waterMeshes[0].geometry,
        waterMeshes[1].geometry,
        latticeMesh.geometry,
        edgeMesh.geometry,
      ]);
      if (lattice) {
        geometries.add(lattice.geometry);
      }
      if (current) {
        geometries.add(current.landGeometry);
        geometries.add(current.water.geometry);
      }
      if (nextWorld) {
        geometries.add(nextWorld.landGeometry);
        geometries.add(nextWorld.water.geometry);
      }
      if (reroll) {
        geometries.add(reroll.next.landGeometry);
        geometries.add(reroll.next.water.geometry);
      }
      for (const geometry of geometries) {
        geometry.dispose();
      }
      warmTarget.dispose();
      landMaterial.dispose();
      latticeMaterial.dispose();
      edgeMaterial.dispose();
      waterMaterial.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  return (
    <div className="terrain-stage">
      <div ref={mountRef} className="terrain-mount" />
      <button
        type="button"
        className="balls-rerun terrain-reroll"
        aria-label="Reroll terrain"
        disabled={busy}
        onClick={() => rerollRef.current()}
      >
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 12a9 9 0 1 1-2.6-6.3" />
          <path d="M21 3v6h-6" />
        </svg>
      </button>
    </div>
  );
}
