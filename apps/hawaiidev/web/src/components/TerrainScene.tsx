import {
  BoidsConfigs,
  CreateFlock,
  DefaultCycle,
  type Flock,
  FlockPhase,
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
  WebGLRenderer,
} from "three";

const DefaultSeed = "default";
const DefaultType = "Grass";
const ViewDirection = new Vector3(0.5, 0.62, 1).normalize();
const Direction = new Vector3();
const WorldUp = new Vector3(0, 1, 0);
const CameraRight = new Vector3();
const CameraUp = new Vector3();
const Corner = new Vector3();
const MinPolar = 0.18;
const MaxPolar = Math.PI / 2 - 0.05;
const WaveLoopMs = 24000;
const MapEdgeDrop = 5;
const MapEdgeColor = "#808080";
const FlightHeadroom = 10;
const CruiseHeadroom = 2;
const FlockCount = 300;
const FlockMaxSpeed = 9;
const FlockMinSpeed = 3.5;
const EdgeMargin = 48;
const EdgeWeight = 5;
const Horizontal = 0.2;
const BirdDummy = new Object3D();
const BirdHeading = new Vector3();
const BirdForward = new Vector3(0, 0, 1);

type Bounds = {
  center: Vector3;
  size: Vector3;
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

function flockFor(terrain: Terrain): Flock {
  const config = BoidsConfigs[0];
  if (!config) {
    throw new Error("No boids configs");
  }
  const options = config.value();
  const peak = terrainPeak(terrain);
  return CreateFlock({
    ...options,
    count: FlockCount,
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

function createBirds(count: number): InstancedMesh {
  const mesh = new InstancedMesh(
    birdGeometry(),
    new MeshLambertMaterial({ color: 0xffb14a }),
    Math.max(count, 1),
  );
  mesh.count = count;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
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

function moodLabel(phase: ReturnType<typeof FlockPhase>): string {
  if (phase === "scatter") {
    return "Scattering";
  }
  if (phase === "land") {
    return "Landing";
  }
  if (phase === "ground") {
    return "Landed";
  }
  if (phase === "takeoff") {
    return "Taking off";
  }
  if (phase === "shift") {
    return "Shifting";
  }
  return "Aligning";
}

function terrainFor(type: string, seed: string): Terrain {
  const config =
    TerrainConfigs.find((entry) => entry.key === type) ?? TerrainConfigs[0];
  if (!config) {
    throw new Error("No terrain configs");
  }
  return GenerateTerrain(config.value(seed));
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

  const [edgeRed, edgeGreen, edgeBlue] = ColorToRgb(MapEdgeColor);
  const edgeBottom = -MapEdgeDrop;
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
  geometry.computeBoundingBox();
  return geometry;
}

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

function syncDirection(azimuth: number, polar: number) {
  const sinPolar = Math.sin(polar);
  Direction.set(
    sinPolar * Math.sin(azimuth),
    Math.cos(polar),
    sinPolar * Math.cos(azimuth),
  );
}

function placeCamera(camera: PerspectiveCamera, bounds: Bounds) {
  const verticalFov = (camera.fov * Math.PI) / 180;
  const horizontalFov =
    2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect);
  const tanVertical = Math.tan(verticalFov / 2);
  const tanHorizontal = Math.tan(horizontalFov / 2);
  CameraRight.crossVectors(WorldUp, Direction);
  if (CameraRight.lengthSq() < 1e-6) {
    CameraRight.set(1, 0, 0);
  } else {
    CameraRight.normalize();
  }
  CameraUp.crossVectors(Direction, CameraRight).normalize();

  const halfX = bounds.size.x / 2;
  const halfY = bounds.size.y / 2;
  const halfZ = bounds.size.z / 2;
  let distance = 0;
  for (const x of [-halfX, halfX]) {
    for (const y of [-halfY, halfY]) {
      for (const z of [-halfZ, halfZ]) {
        Corner.set(x, y, z);
        const towardCamera = Corner.dot(Direction);
        const horizontal = Math.abs(Corner.dot(CameraRight)) / tanHorizontal;
        const vertical = Math.abs(Corner.dot(CameraUp)) / tanVertical;
        distance = Math.max(
          distance,
          towardCamera + horizontal,
          towardCamera + vertical,
        );
      }
    }
  }

  distance *= 1.08;
  camera.position.copy(bounds.center).addScaledVector(Direction, distance);
  camera.near = Math.max(0.1, distance / 100);
  camera.far = distance * 4;
  camera.lookAt(bounds.center);
  camera.updateProjectionMatrix();
}

export default function TerrainScene() {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const meshRef = useRef<Mesh | null>(null);
  const waterMeshRef = useRef<Mesh | null>(null);
  const birdsRef = useRef<InstancedMesh | null>(null);
  const flockRef = useRef<Flock | null>(null);
  const playbackRef = useRef<WaterPlayback | null>(null);
  const boundsRef = useRef<Bounds | null>(null);
  const renderRef = useRef<() => void>(() => {});
  const frameRef = useRef<(bounds: Bounds) => void>(() => {});
  const [seed, setSeed] = useState(DefaultSeed);
  const [type, setType] = useState(DefaultType);
  const [mood, setMood] = useState("Aligning");
  const publishMoodRef = useRef<(label: string) => void>(() => {});
  publishMoodRef.current = (label) => {
    setMood((current) => (current === label ? current : label));
  };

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
    sceneRef.current = scene;
    const camera = new PerspectiveCamera(40, 1, 0.1, 2000);
    scene.add(new AmbientLight(0xffffff, 0.55));
    const sun = new DirectionalLight(0xffffff, 1.4);
    sun.position.set(0.6, 1, 0.45);
    scene.add(sun);
    const fill = new DirectionalLight(0xffffff, 0.3);
    fill.position.set(-0.5, 0.4, -0.2);
    scene.add(fill);

    const geometry = new BufferGeometry();
    const material = new MeshLambertMaterial({ vertexColors: true });
    const mesh = new Mesh(geometry, material);
    meshRef.current = mesh;
    scene.add(mesh);
    const waterMaterial = new MeshLambertMaterial({
      vertexColors: true,
      side: DoubleSide,
    });
    const waterGeometry = new BufferGeometry();
    const waterMesh = new Mesh(waterGeometry, waterMaterial);
    waterMeshRef.current = waterMesh;
    scene.add(waterMesh);
    mount.appendChild(canvas);

    const render = () => {
      renderer.render(scene, camera);
    };
    renderRef.current = render;

    let animation = 0;
    let last = performance.now();
    let shownAt = 0;
    const tick = (time: number) => {
      animation = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (time - last) / 1000);
      last = time;
      const playback = playbackRef.current;
      if (playback) {
        applyWater(playback, time);
      }
      const flock = flockRef.current;
      const birds = birdsRef.current;
      if (flock && birds) {
        StepFlock(flock, dt);
        writeBirds(birds, flock);
        if (flock.cycle && time - shownAt > 100) {
          shownAt = time;
          publishMoodRef.current(moodLabel(FlockPhase(flock)));
        }
      }
      render();
    };
    animation = requestAnimationFrame(tick);

    const frame = (bounds: Bounds) => {
      boundsRef.current = bounds;
      placeCamera(camera, bounds);
      render();
    };
    frameRef.current = frame;

    const resize = () => {
      const width = mount.clientWidth;
      const height = mount.clientHeight;
      renderer.setPixelRatio(window.devicePixelRatio);
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
      const bounds = boundsRef.current;
      if (bounds) {
        placeCamera(camera, bounds);
      }
      render();
    };

    const orbit = {
      azimuth: Math.atan2(ViewDirection.x, ViewDirection.z),
      polar: Math.acos(Math.min(1, Math.max(-1, ViewDirection.y))),
    };
    syncDirection(orbit.azimuth, orbit.polar);

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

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
      if (!dragging) {
        return;
      }
      const bounds = boundsRef.current;
      if (!bounds) {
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
      placeCamera(camera, bounds);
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

    return () => {
      cancelAnimationFrame(animation);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      renderRef.current = () => {};
      frameRef.current = () => {};
      boundsRef.current = null;
      playbackRef.current = null;
      sceneRef.current = null;
      meshRef.current = null;
      waterMeshRef.current = null;
      geometry.dispose();
      mesh.geometry.dispose();
      material.dispose();
      waterGeometry.dispose();
      if (waterMesh.geometry !== waterGeometry) {
        waterMesh.geometry.dispose();
      }
      waterMaterial.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    const mesh = meshRef.current;
    const waterMesh = waterMeshRef.current;
    if (!scene || !mesh || !waterMesh) {
      return;
    }

    const terrain = terrainFor(type, seed);
    const waves = CreateWaterWaves(terrain, seed);
    const next = terracedGeometry(terrain, waves.amplitudes);
    const previous = mesh.geometry;
    mesh.geometry = next;
    previous.dispose();

    const surface = createWaterSurface(terrain);
    const previousWater = waterMesh.geometry;
    waterMesh.geometry = surface.geometry;
    previousWater.dispose();
    const playback = { surface, waves };
    playbackRef.current = playback;
    applyWater(playback, performance.now());

    const flock = flockFor(terrain);
    flockRef.current = flock;
    const previousBirds = birdsRef.current;
    if (previousBirds) {
      disposeBirds(previousBirds);
    }
    const birds = createBirds(flock.boids.length);
    writeBirds(birds, flock);
    scene.add(birds);
    birdsRef.current = birds;
    publishMoodRef.current(moodLabel(FlockPhase(flock)));

    const box = next.boundingBox;
    if (!box) {
      throw new Error("Terrain mesh has no bounds");
    }
    const center = box.getCenter(new Vector3());
    const size = box.getSize(new Vector3());
    const bottom = box.min.y;
    const ceiling = flock.size.height;
    center.y = (bottom + ceiling) / 2;
    size.y = Math.max(size.y, ceiling - bottom);
    frameRef.current({ center, size });

    return () => {
      disposeBirds(birds);
      if (birdsRef.current === birds) {
        birdsRef.current = null;
      }
      if (flockRef.current === flock) {
        flockRef.current = null;
      }
    };
  }, [seed, type]);

  return (
    <div
      ref={mountRef}
      style={{
        position: "fixed",
        inset: 0,
        background: "#111111",
      }}
    >
      <form
        onSubmit={(event) => event.preventDefault()}
        style={{
          position: "absolute",
          top: 16,
          left: 16,
          zIndex: 1,
          display: "flex",
          gap: 12,
          padding: 12,
          background: "rgba(0, 0, 0, 0.72)",
          color: "#ffffff",
          borderRadius: 8,
        }}
      >
        <label style={fieldStyle}>
          Seed
          <input
            value={seed}
            onChange={(event) => setSeed(event.target.value)}
            spellCheck={false}
            style={controlStyle}
          />
        </label>
        <label style={fieldStyle}>
          Terrain
          <select
            value={type}
            onChange={(event) => setType(event.target.value)}
            style={controlStyle}
          >
            {TerrainConfigs.map((entry) => (
              <option key={entry.key} value={entry.key}>
                {entry.key}
              </option>
            ))}
          </select>
        </label>
        <span style={fieldStyle}>
          Flock
          <span>{mood}</span>
        </span>
      </form>
    </div>
  );
}

const fieldStyle = {
  display: "flex",
  flexDirection: "column",
  gap: 4,
  font: "13px/1.2 system-ui, sans-serif",
} as const;

const controlStyle = {
  background: "#1a1a1a",
  color: "#ffffff",
  border: "1px solid #444444",
  borderRadius: 4,
  padding: "6px 8px",
  font: "inherit",
  minWidth: 140,
} as const;
