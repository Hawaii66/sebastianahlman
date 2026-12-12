import {
  AdvanceScript,
  CreateScript,
  type CyclePhase,
  type CycleScript,
  ModulateSteering,
  ScriptAlign,
} from "./cycle";
import type {
  Boid,
  BoidsOptions,
  CycleConfig,
  Flock,
  GroundSample,
  Rule,
  Size,
  SteeringConfig,
  Vec3,
} from "./types";
import { AddScaled, Length, SetLength } from "./vec";

const MaxStep = 0.05;
const GroundClearance = 1;
const VerticalWeight = 4;
const LiftHeight = 10;
const LiftForce = 0.55;
const TerrainClearance = 2;
const TerrainLook = 28;
const TerrainAvoidWeight = 8;
const TerrainCeilingMargin = 2;
const KeySpan = 100003;
const KeyOffset = 50000;

type Grid = {
  cellSize: number;
  buckets: Map<number, number[]>;
  used: number[];
  active: boolean;
};

type Scratch = {
  grid: Grid;
  separation: Vec3;
  alignment: Vec3;
  cohesion: Vec3;
  avoid: Vec3;
  desired: Vec3;
  sepCount: number;
  alignCount: number;
  cohCount: number;
  avoidCount: number;
  sepRadiusSq: number;
  alignRadiusSq: number;
  cohRadiusSq: number;
  avoidRadiusSq: number;
  index: number;
  accelerations: Vec3[];
};

const scratches = new WeakMap<Flock, Scratch>();
const scripts = new WeakMap<Flock, CycleScript>();
const lifted = new WeakMap<Flock, boolean>();

export function FlockPhase(flock: Flock): CyclePhase {
  return scripts.get(flock)?.phase ?? "align";
}

export function FlockAlign(flock: Flock): number | null {
  const script = scripts.get(flock);
  if (!script || !flock.cycle) {
    return null;
  }
  return ScriptAlign(script);
}

function Finite(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function SanitizeSize(size: Size): Size {
  return {
    width: Math.max(1, Finite(size.width, 1)),
    height: Math.max(1, Finite(size.height, 1)),
    depth: Math.max(1, Finite(size.depth, 1)),
  };
}

function SanitizeRule(rule: Rule): Rule {
  return {
    weight: Finite(rule.weight, 0),
    radius: Math.max(0, Finite(rule.radius, 0)),
  };
}

function SanitizeSteering(steering: SteeringConfig): SteeringConfig {
  const maxSpeed = Math.max(0.01, Finite(steering.maxSpeed, 0.01));
  return {
    separation: SanitizeRule(steering.separation),
    alignment: SanitizeRule(steering.alignment),
    cohesion: SanitizeRule(steering.cohesion),
    avoid: SanitizeRule(steering.avoid),
    bounds: {
      weight: Finite(steering.bounds.weight, 0),
      margin: Math.max(0, Finite(steering.bounds.margin, 0)),
    },
    level: Math.max(0, Finite(steering.level, 0)),
    maxSpeed,
    maxForce: Math.max(0, Finite(steering.maxForce, 0)),
    minSpeed: Math.min(maxSpeed, Math.max(0, Finite(steering.minSpeed, 0))),
  };
}

function FamilyCounts(options: BoidsOptions): number[] {
  if (options.families && options.families.length > 0) {
    return options.families.map((n) => Math.max(0, Math.floor(Finite(n, 0))));
  }
  return [Math.max(0, Math.floor(Finite(options.count, 0)))];
}

function HashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function Mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function CreateRandom(seed: string | undefined): () => number {
  if (seed === undefined) {
    return Math.random;
  }
  return Mulberry32(HashSeed(seed));
}

function SampleGround(
  ground: GroundSample,
  x: number,
  z: number,
  ceiling: number,
): number {
  const height = ground(x, z);
  if (!Number.isFinite(height)) {
    return 0;
  }
  return Math.min(ceiling, Math.max(0, height));
}

function OverWater(flock: Flock, boid: Boid): boolean {
  const water = flock.water;
  if (!water) {
    return false;
  }
  return water(boid.position.x, boid.position.z);
}

function LandingY(flock: Flock, boid: Boid): number {
  if (!flock.ground) {
    return Math.min(GroundClearance, flock.size.height / 2);
  }
  return SampleGround(
    flock.ground,
    boid.position.x,
    boid.position.z,
    flock.size.height,
  );
}

function Spawn(
  random: () => number,
  size: Size,
  margin: number,
  ground: GroundSample | null,
  cruiseHeight: number | null,
  family: number,
  familyCount: number,
): Vec3 {
  const sky = cruiseHeight ?? size.height;
  const insetX = Math.min(Math.max(0, margin), size.width * 0.12);
  const insetY = Math.min(Math.max(0, margin), sky / 2);
  const insetZ = Math.min(Math.max(0, margin), size.depth * 0.12);
  const minX = insetX;
  const maxX = size.width - insetX;
  const minZ = insetZ;
  const maxZ = size.depth - insetZ;
  const position = {
    x: minX + random() * Math.max(0, maxX - minX),
    y: insetY + random() * (sky - insetY * 2),
    z: minZ + random() * Math.max(0, maxZ - minZ),
  };
  if (familyCount > 1) {
    const angle = ((family + 0.5) / familyCount) * Math.PI * 2;
    const cx = size.width / 2 + Math.cos(angle) * size.width * 0.28;
    const cz = size.depth / 2 + Math.sin(angle) * size.depth * 0.28;
    const blend = 0.55;
    position.x = position.x * (1 - blend) + cx * blend;
    position.z = position.z * (1 - blend) + cz * blend;
    position.x = Math.min(maxX, Math.max(minX, position.x));
    position.z = Math.min(maxZ, Math.max(minZ, position.z));
  }
  if (!ground) {
    return position;
  }
  const surface = SampleGround(ground, position.x, position.z, size.height);
  const low = Math.min(sky, surface + TerrainClearance);
  if (position.y < low) {
    const span = sky - low;
    position.y = span <= 0 ? sky : low + random() * span;
  }
  if (position.y > sky) {
    position.y = sky;
  }
  return position;
}

function SpawnVelocity(
  random: () => number,
  minSpeed: number,
  maxSpeed: number,
  level: number,
): Vec3 {
  const theta = random() * Math.PI * 2;
  const flat = Math.min(1, Math.max(0, level) / 2);
  const poleLimit = 1 - 0.82 * flat;
  const pole = (random() * 2 - 1) * poleLimit;
  const ring = Math.sqrt(Math.max(0, 1 - pole * pole));
  const speed = minSpeed + random() * (maxSpeed - minSpeed);
  return {
    x: Math.cos(theta) * ring * speed,
    y: pole * speed,
    z: Math.sin(theta) * ring * speed,
  };
}

function CreateGrid(): Grid {
  return {
    cellSize: 1,
    buckets: new Map(),
    used: [],
    active: false,
  };
}

function ScratchFor(flock: Flock): Scratch {
  let scratch = scratches.get(flock);
  if (!scratch) {
    scratch = {
      grid: CreateGrid(),
      separation: { x: 0, y: 0, z: 0 },
      alignment: { x: 0, y: 0, z: 0 },
      cohesion: { x: 0, y: 0, z: 0 },
      avoid: { x: 0, y: 0, z: 0 },
      desired: { x: 0, y: 0, z: 0 },
      sepCount: 0,
      alignCount: 0,
      cohCount: 0,
      avoidCount: 0,
      sepRadiusSq: 0,
      alignRadiusSq: 0,
      cohRadiusSq: 0,
      avoidRadiusSq: 0,
      index: 0,
      accelerations: [],
    };
    scratches.set(flock, scratch);
  }
  return scratch;
}

function CellKey(ix: number, iy: number, iz: number): number {
  return (
    ((ix + KeyOffset) * KeySpan + (iy + KeyOffset)) * KeySpan + (iz + KeyOffset)
  );
}

function Rebuild(
  grid: Grid,
  boids: Boid[],
  cellSize: number,
  size: Size,
  airborneOnly: (boid: Boid) => boolean,
) {
  for (let i = 0; i < grid.used.length; i++) {
    const bucket = grid.buckets.get(grid.used[i] ?? 0);
    if (bucket) {
      bucket.length = 0;
    }
  }
  grid.used.length = 0;
  grid.cellSize = cellSize;
  const maxIndex =
    Math.floor(Math.max(size.width, size.height, size.depth) / cellSize) + 1;
  grid.active = cellSize > 0 && maxIndex < KeyOffset;
  if (!grid.active) {
    return;
  }

  for (let i = 0; i < boids.length; i++) {
    const boid = boids[i];
    const position = boid?.position;
    if (!boid || !position || !airborneOnly(boid)) {
      continue;
    }
    const key = CellKey(
      Math.floor(position.x / cellSize),
      Math.floor(position.y / cellSize),
      Math.floor(position.z / cellSize),
    );
    let bucket = grid.buckets.get(key);
    if (!bucket) {
      bucket = [];
      grid.buckets.set(key, bucket);
    }
    if (bucket.length === 0) {
      grid.used.push(key);
    }
    bucket.push(i);
  }
}

function ForNeighbors(flock: Flock, scratch: Scratch) {
  const { grid } = scratch;
  const { boids } = flock;
  const index = scratch.index;
  if (!grid.active) {
    for (let other = 0; other < boids.length; other++) {
      if (other !== index) {
        Consider(flock, scratch, other);
      }
    }
    return;
  }

  const position = boids[index]?.position;
  if (!position) {
    return;
  }
  const cx = Math.floor(position.x / grid.cellSize);
  const cy = Math.floor(position.y / grid.cellSize);
  const cz = Math.floor(position.z / grid.cellSize);
  for (let ix = cx - 1; ix <= cx + 1; ix++) {
    for (let iy = cy - 1; iy <= cy + 1; iy++) {
      for (let iz = cz - 1; iz <= cz + 1; iz++) {
        const bucket = grid.buckets.get(CellKey(ix, iy, iz));
        if (!bucket) {
          continue;
        }
        for (let n = 0; n < bucket.length; n++) {
          const other = bucket[n];
          if (other !== undefined && other !== index) {
            Consider(flock, scratch, other);
          }
        }
      }
    }
  }
}

function EdgePressure(distance: number, margin: number): number {
  if (margin <= 0 || distance >= margin) {
    return 0;
  }
  const t = 1 - distance / margin;
  const soft = t * t;
  return soft * soft;
}

function Contribute(
  accel: Vec3,
  direction: Vec3,
  velocity: Vec3,
  weight: number,
  maxSpeed: number,
  maxForce: number,
) {
  if (weight === 0) {
    return;
  }
  const mag = Math.hypot(direction.x, direction.y, direction.z);
  if (mag < 1e-8) {
    return;
  }
  const scale = maxSpeed / mag;
  let steerX = direction.x * scale - velocity.x;
  let steerY = direction.y * scale - velocity.y;
  let steerZ = direction.z * scale - velocity.z;
  const steerMag = Math.hypot(steerX, steerY, steerZ);
  if (steerMag > maxForce && steerMag > 0) {
    const limit = maxForce / steerMag;
    steerX *= limit;
    steerY *= limit;
    steerZ *= limit;
  }
  accel.x += steerX * weight;
  accel.y += steerY * weight;
  accel.z += steerZ * weight;
}

function Acceleration(scratch: Scratch, index: number): Vec3 {
  let accel = scratch.accelerations[index];
  if (!accel) {
    accel = { x: 0, y: 0, z: 0 };
    scratch.accelerations[index] = accel;
  }
  accel.x = 0;
  accel.y = 0;
  accel.z = 0;
  return accel;
}

function ResetNeighbors(scratch: Scratch) {
  scratch.separation.x = 0;
  scratch.separation.y = 0;
  scratch.separation.z = 0;
  scratch.alignment.x = 0;
  scratch.alignment.y = 0;
  scratch.alignment.z = 0;
  scratch.cohesion.x = 0;
  scratch.cohesion.y = 0;
  scratch.cohesion.z = 0;
  scratch.avoid.x = 0;
  scratch.avoid.y = 0;
  scratch.avoid.z = 0;
  scratch.sepCount = 0;
  scratch.alignCount = 0;
  scratch.cohCount = 0;
  scratch.avoidCount = 0;
}

function PushAway(target: Vec3, dx: number, dy: number, dz: number, distSq: number) {
  if (distSq === 0) {
    target.x += 1;
  } else {
    const inv = 1 / distSq;
    target.x += dx * inv;
    target.y += dy * inv;
    target.z += dz * inv;
  }
}

function Consider(flock: Flock, scratch: Scratch, other: number) {
  const self = flock.boids[scratch.index];
  const neighbor = flock.boids[other];
  if (!self || !neighbor) {
    return;
  }
  const dx = self.position.x - neighbor.position.x;
  const dy = self.position.y - neighbor.position.y;
  const dz = self.position.z - neighbor.position.z;
  const distSq = dx * dx + dy * dy + dz * dz;

  if (self.family !== neighbor.family) {
    if (scratch.avoidRadiusSq > 0 && distSq <= scratch.avoidRadiusSq) {
      PushAway(scratch.avoid, dx, dy, dz, distSq);
      scratch.avoidCount += 1;
    }
    return;
  }

  if (scratch.sepRadiusSq > 0 && distSq <= scratch.sepRadiusSq) {
    PushAway(scratch.separation, dx, dy, dz, distSq);
    scratch.sepCount += 1;
  }
  if (scratch.alignRadiusSq > 0 && distSq <= scratch.alignRadiusSq) {
    scratch.alignment.x += neighbor.velocity.x;
    scratch.alignment.y += neighbor.velocity.y;
    scratch.alignment.z += neighbor.velocity.z;
    scratch.alignCount += 1;
  }
  if (scratch.cohRadiusSq > 0 && distSq <= scratch.cohRadiusSq) {
    scratch.cohesion.x += neighbor.position.x;
    scratch.cohesion.y += neighbor.position.y;
    scratch.cohesion.z += neighbor.position.z;
    scratch.cohCount += 1;
  }
}

function ApplyNeighbors(
  flock: Flock,
  scratch: Scratch,
  index: number,
  accel: Vec3,
  steering: SteeringConfig,
) {
  const boid = flock.boids[index];
  if (!boid) {
    return;
  }
  if (scratch.sepCount > 0) {
    Contribute(
      accel,
      scratch.separation,
      boid.velocity,
      steering.separation.weight,
      steering.maxSpeed,
      steering.maxForce,
    );
  }
  if (scratch.alignCount > 0) {
    const count = scratch.alignCount;
    scratch.alignment.x /= count;
    scratch.alignment.y /= count;
    scratch.alignment.z /= count;
    Contribute(
      accel,
      scratch.alignment,
      boid.velocity,
      steering.alignment.weight,
      steering.maxSpeed,
      steering.maxForce,
    );
  }
  if (scratch.cohCount > 0) {
    const count = scratch.cohCount;
    scratch.cohesion.x = scratch.cohesion.x / count - boid.position.x;
    scratch.cohesion.y = scratch.cohesion.y / count - boid.position.y;
    scratch.cohesion.z = scratch.cohesion.z / count - boid.position.z;
    Contribute(
      accel,
      scratch.cohesion,
      boid.velocity,
      steering.cohesion.weight,
      steering.maxSpeed,
      steering.maxForce,
    );
  }
  if (scratch.avoidCount > 0) {
    Contribute(
      accel,
      scratch.avoid,
      boid.velocity,
      steering.avoid.weight,
      steering.maxSpeed,
      steering.maxForce,
    );
  }
}

function RememberSky(flock: Flock, phase: CyclePhase) {
  if (phase === "takeoff") {
    lifted.set(flock, true);
  } else if (phase === "land" || phase === "ground") {
    lifted.set(flock, false);
  }
}

function AboveCruise(flock: Flock): boolean {
  return lifted.get(flock) === true;
}

function SteerTop(flock: Flock): number {
  if (flock.cruiseHeight === null || AboveCruise(flock)) {
    return flock.size.height;
  }
  return flock.cruiseHeight;
}

function HardTop(flock: Flock, phase: CyclePhase): number {
  if (
    flock.cruiseHeight === null ||
    AboveCruise(flock) ||
    phase === "land" ||
    phase === "ground" ||
    phase === "takeoff"
  ) {
    return flock.size.height;
  }
  return flock.cruiseHeight;
}

function ApplyBounds(
  flock: Flock,
  scratch: Scratch,
  boid: Boid,
  accel: Vec3,
  steering: SteeringConfig,
  floor: boolean,
) {
  const { bounds, maxSpeed, maxForce } = steering;
  if (bounds.weight === 0 || bounds.margin <= 0) {
    return;
  }
  const { position, velocity } = boid;
  const { width, depth } = flock.size;
  const desired = scratch.desired;
  const top = SteerTop(flock);
  const margin = flock.ground
    ? Math.min(bounds.margin, TerrainCeilingMargin)
    : bounds.margin;
  const band =
    flock.cruiseHeight !== null && top === flock.cruiseHeight
      ? Math.min(margin, 0.35)
      : margin;
  const alongX = Math.min(position.x, width - position.x);
  const alongZ = Math.min(position.z, depth - position.z);
  const xPressure = EdgePressure(alongX, bounds.margin);
  const zPressure = EdgePressure(alongZ, bounds.margin);
  if (xPressure > 0) {
    desired.x = position.x < width / 2 ? maxSpeed : -maxSpeed;
    desired.y = 0;
    desired.z = 0;
    Contribute(
      accel,
      desired,
      velocity,
      bounds.weight * xPressure,
      maxSpeed,
      maxForce,
    );
  }
  if (zPressure > 0) {
    desired.x = 0;
    desired.y = 0;
    desired.z = position.z < depth / 2 ? maxSpeed : -maxSpeed;
    Contribute(
      accel,
      desired,
      velocity,
      bounds.weight * zPressure,
      maxSpeed,
      maxForce,
    );
  }
  desired.x = 0;
  desired.y = 0;
  desired.z = 0;
  if (floor && !flock.ground && position.y < bounds.margin) {
    desired.y = maxSpeed;
  } else if (position.y > top - band) {
    desired.y = -maxSpeed;
  }
  Contribute(accel, desired, velocity, bounds.weight, maxSpeed, maxForce);
}

function ApplyTerrain(
  flock: Flock,
  scratch: Scratch,
  boid: Boid,
  accel: Vec3,
  steering: SteeringConfig,
  settling: boolean,
  limit: number,
) {
  const ground = flock.ground;
  if (!ground) {
    return;
  }
  const { position, velocity } = boid;
  const ceiling = flock.size.height;
  let ahead = SampleGround(ground, position.x, position.z, ceiling);
  const horizontal = Math.hypot(velocity.x, velocity.z);
  let dirX = 1;
  let dirZ = 0;
  let reach = 6;
  if (horizontal > 1e-3) {
    const inv = 1 / horizontal;
    dirX = velocity.x * inv;
    dirZ = velocity.z * inv;
    reach = Math.min(TerrainLook, Math.max(6, horizontal * 1.6));
    ahead = Math.max(
      ahead,
      SampleGround(
        ground,
        position.x + dirX * reach * 0.35,
        position.z + dirZ * reach * 0.35,
        ceiling,
      ),
      SampleGround(
        ground,
        position.x + dirX * reach * 0.7,
        position.z + dirZ * reach * 0.7,
        ceiling,
      ),
      SampleGround(
        ground,
        position.x + dirX * reach,
        position.z + dirZ * reach,
        ceiling,
      ),
    );
  }
  const pad = settling ? 0 : TerrainClearance;
  const goal = Math.min(limit, ahead + pad);
  const deficit = goal - position.y;
  if (deficit <= 0) {
    return;
  }
  const severity = Math.min(1, deficit / 6);
  const desired = scratch.desired;
  const keep = 1 - 0.9 * severity;
  desired.x = velocity.x * keep;
  desired.y = steering.maxSpeed;
  desired.z = velocity.z * keep;
  if (horizontal > 1e-3) {
    const side = reach * 0.45;
    const px = -dirZ;
    const pz = dirX;
    const left = SampleGround(
      ground,
      position.x + px * side,
      position.z + pz * side,
      ceiling,
    );
    const right = SampleGround(
      ground,
      position.x - px * side,
      position.z - pz * side,
      ceiling,
    );
    if (Math.abs(left - right) > 1) {
      const turn = left < right ? 1 : -1;
      const slide = steering.maxSpeed * severity;
      desired.x += px * turn * slide;
      desired.z += pz * turn * slide;
    }
  }
  Contribute(
    accel,
    desired,
    velocity,
    2 + severity * (TerrainAvoidWeight - 2),
    steering.maxSpeed,
    steering.maxForce,
  );
}

function ApplyDescent(
  scratch: Scratch,
  boid: Boid,
  accel: Vec3,
  steering: SteeringConfig,
) {
  const desired = scratch.desired;
  desired.x = boid.velocity.x * 0.35;
  desired.y = -steering.maxSpeed;
  desired.z = boid.velocity.z * 0.35;
  Contribute(
    accel,
    desired,
    boid.velocity,
    VerticalWeight,
    steering.maxSpeed,
    steering.maxForce,
  );
}

function ApplyLift(accel: Vec3, boid: Boid, groundY: number, maxForce: number) {
  const risen = boid.position.y - groundY;
  if (risen >= LiftHeight) {
    return;
  }
  const fade = 1 - Math.max(0, risen) / LiftHeight;
  accel.y += maxForce * LiftForce * fade;
}

function HasLanded(boid: Boid, groundY: number): boolean {
  return boid.position.y <= groundY + 0.2;
}

function Park(boid: Boid, groundY: number) {
  boid.position.y = groundY;
  const horizontal = Math.hypot(boid.velocity.x, boid.velocity.z);
  if (horizontal > 1e-4) {
    const inv = 1 / horizontal;
    boid.velocity.x *= inv;
    boid.velocity.z *= inv;
  } else {
    const facing =
      (boid.position.x * 12.9898 + boid.position.z * 78.233) % (Math.PI * 2);
    boid.velocity.x = Math.cos(facing);
    boid.velocity.z = Math.sin(facing);
  }
  boid.velocity.y = 0;
}

function Settle(boid: Boid, phase: CyclePhase, groundY: number) {
  if (phase !== "land" && phase !== "ground") {
    return;
  }
  if (phase === "ground" && boid.position.y < groundY + 1.5) {
    Park(boid, groundY);
    return;
  }
  if (boid.position.y <= groundY + 0.05) {
    Park(boid, groundY);
  }
}

function ApplyLevel(
  scratch: Scratch,
  boid: Boid,
  accel: Vec3,
  steering: SteeringConfig,
) {
  if (steering.level === 0) {
    return;
  }
  const { velocity } = boid;
  const desired = scratch.desired;
  const horizontal = Math.hypot(velocity.x, velocity.z);
  if (horizontal < 1e-4) {
    desired.x = 1;
    desired.y = 0;
    desired.z = 0;
  } else {
    desired.x = velocity.x;
    desired.y = 0;
    desired.z = velocity.z;
  }
  Contribute(
    accel,
    desired,
    velocity,
    steering.level,
    steering.maxSpeed,
    steering.maxForce,
  );
}

function Integrate(
  boid: Boid,
  accel: Vec3,
  steering: SteeringConfig,
  dt: number,
) {
  AddScaled(boid.velocity, boid.velocity, accel, dt);
  const speed = Length(boid.velocity);
  if (speed > steering.maxSpeed) {
    SetLength(boid.velocity, boid.velocity, steering.maxSpeed);
  } else if (speed < steering.minSpeed) {
    if (speed > 1e-8) {
      SetLength(boid.velocity, boid.velocity, steering.minSpeed);
    } else {
      boid.velocity.x = steering.minSpeed;
      boid.velocity.y = 0;
      boid.velocity.z = 0;
    }
  }
  AddScaled(boid.position, boid.position, boid.velocity, dt);
}

function Contain(flock: Flock, boid: Boid, phase: CyclePhase) {
  const { position, velocity } = boid;
  const { size } = flock;
  if (position.x < 0) {
    position.x = 0;
    velocity.x = Math.abs(velocity.x);
  } else if (position.x > size.width) {
    position.x = size.width;
    velocity.x = -Math.abs(velocity.x);
  }
  if (position.z < 0) {
    position.z = 0;
    velocity.z = Math.abs(velocity.z);
  } else if (position.z > size.depth) {
    position.z = size.depth;
    velocity.z = -Math.abs(velocity.z);
  }
  const floor = flock.ground
    ? SampleGround(flock.ground, position.x, position.z, size.height)
    : 0;
  if (position.y < floor) {
    position.y = floor;
    if (velocity.y < 0) {
      velocity.y = flock.ground ? 0 : -velocity.y;
    }
  } else if (position.y > HardTop(flock, phase)) {
    position.y = HardTop(flock, phase);
    velocity.y = -Math.abs(velocity.y);
  }
}

export function CreateFlock(options: BoidsOptions): Flock {
  const size = SanitizeSize(options.size);
  const steering = SanitizeSteering(options.steering);
  const families = FamilyCounts(options);
  const familyCount = Math.max(1, families.length);
  const ground = options.ground ?? null;
  const water = options.water ?? null;
  const cruiseHeight = SanitizeCruise(options.cruiseHeight, size.height);
  const random = CreateRandom(options.seed);
  const boids: Boid[] = [];
  for (let family = 0; family < families.length; family++) {
    const members = families[family] ?? 0;
    for (let i = 0; i < members; i++) {
      boids.push({
        position: Spawn(
          random,
          size,
          steering.bounds.margin,
          ground,
          cruiseHeight,
          family,
          familyCount,
        ),
        velocity: SpawnVelocity(
          random,
          steering.minSpeed,
          steering.maxSpeed,
          steering.level,
        ),
        family,
      });
    }
  }
  const flock: Flock = {
    boids,
    size,
    steering,
    time: 0,
    cycle: SanitizeCycle(options.cycle),
    ground,
    water,
    cruiseHeight,
  };
  BindFlockCycle(flock, options.seed);
  return flock;
}

/** Attach cycle script state after transferring a flock across threads. */
export function BindFlockCycle(flock: Flock, seed?: string): void {
  if (!flock.cycle) {
    return;
  }
  const cycleRandom =
    seed === undefined
      ? Math.random
      : Mulberry32(HashSeed(`${seed}:cycle`));
  scripts.set(flock, CreateScript(cycleRandom, flock.cycle.period));
}

function SanitizeCruise(
  value: number | undefined,
  height: number,
): number | null {
  if (value === undefined || !Number.isFinite(value)) {
    return null;
  }
  return Math.min(height, Math.max(0, value));
}

function SanitizeCycle(
  cycle: CycleConfig | null | undefined,
): CycleConfig | null {
  if (!cycle || !Number.isFinite(cycle.period) || cycle.period <= 0) {
    return null;
  }
  return { period: cycle.period };
}

export function ApplySteering(flock: Flock, steering: SteeringConfig): void {
  flock.steering = SanitizeSteering(steering);
}

export function StepFlock(flock: Flock, dt: number): void {
  const step = Math.min(MaxStep, Math.max(0, dt));
  if (step === 0 || flock.boids.length === 0) {
    return;
  }

  if (flock.cycle) {
    flock.time += step;
    const script = scripts.get(flock);
    if (script) {
      AdvanceScript(script, step, flock.cycle.period);
    }
  }
  const steering = ModulateSteering(flock.steering, FlockAlign(flock));
  const cruise = ModulateSteering(flock.steering, flock.cycle ? 1 : null);
  const phase: CyclePhase = FlockPhase(flock);
  RememberSky(flock, phase);
  const sky = SteerTop(flock);
  const settling = phase === "land" || phase === "ground";
  const leavingLevel = settling || phase === "takeoff";
  const { boids, size } = flock;
  const flight = phase === "ground" ? { ...steering, minSpeed: 0 } : steering;
  const sepRadius =
    steering.separation.weight !== 0 ? steering.separation.radius : 0;
  const alignRadius =
    steering.alignment.weight !== 0 ? steering.alignment.radius : 0;
  const cohRadius =
    steering.cohesion.weight !== 0 ? steering.cohesion.radius : 0;
  const avoidRadius =
    steering.avoid.weight !== 0 ? steering.avoid.radius : 0;
  const radius = Math.max(sepRadius, alignRadius, cohRadius, avoidRadius);
  const scratch = ScratchFor(flock);
  const flying = (boid: Boid) => !settling || OverWater(flock, boid);
  if (radius > 0) {
    Rebuild(scratch.grid, boids, radius, size, flying);
  } else {
    scratch.grid.active = false;
  }

  scratch.sepRadiusSq = sepRadius * sepRadius;
  scratch.alignRadiusSq = alignRadius * alignRadius;
  scratch.cohRadiusSq = cohRadius * cohRadius;
  scratch.avoidRadiusSq = avoidRadius * avoidRadius;

  for (let index = 0; index < boids.length; index++) {
    const accel = Acceleration(scratch, index);
    const boid = boids[index];
    if (!boid) {
      continue;
    }
    const aloft = settling && OverWater(flock, boid);
    const guide = aloft ? cruise : steering;
    if (radius > 0 && (!settling || aloft)) {
      ResetNeighbors(scratch);
      scratch.index = index;
      ForNeighbors(flock, scratch);
      ApplyNeighbors(flock, scratch, index, accel, guide);
    }
    const surface = LandingY(flock, boid);
    if (!(settling && !aloft && HasLanded(boid, surface))) {
      ApplyBounds(flock, scratch, boid, accel, guide, !leavingLevel || aloft);
      if (phase === "takeoff" || aloft) {
        if (phase === "takeoff") {
          ApplyLift(accel, boid, surface, steering.maxForce);
        }
        ApplyLevel(scratch, boid, accel, guide);
        ApplyTerrain(flock, scratch, boid, accel, guide, false, sky);
      } else if (settling && boid.position.y > surface) {
        ApplyDescent(scratch, boid, accel, steering);
        ApplyTerrain(flock, scratch, boid, accel, steering, true, sky);
      } else if (!leavingLevel) {
        ApplyLevel(scratch, boid, accel, steering);
        ApplyTerrain(flock, scratch, boid, accel, steering, false, sky);
      }
    }
  }

  for (let index = 0; index < boids.length; index++) {
    const boid = boids[index];
    const accel = scratch.accelerations[index];
    if (!boid || !accel) {
      continue;
    }
    const surface = LandingY(flock, boid);
    const aloft = settling && OverWater(flock, boid);
    if (settling && !aloft && HasLanded(boid, surface)) {
      Park(boid, surface);
      continue;
    }
    Integrate(boid, accel, aloft ? cruise : flight, step);
    Contain(flock, boid, phase);
    if (!OverWater(flock, boid)) {
      Settle(boid, phase, LandingY(flock, boid));
    }
  }
}
