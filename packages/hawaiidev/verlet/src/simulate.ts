import type {
  BallAnimation,
  BallColor,
  BallFrame,
  BallOptions,
  BallRun,
  ImageBuffer,
} from "./types";

const PhysicsRate = 240;
const CalmShift = 0.45;
const CalmHold = 0.5;
const PassesSpawn = 4;
const PassesSettle = 10;
const Slop = 0;
const Bounce = 0.03;
const MaxSpeedFactor = 22;
const DefaultSize = 100;
const DefaultRadius = 1.25;
/** Extra damping once the pack is full (no gravity; bleed velocity until calm). */
const SettleDamping = 4.5;
const EmitterCount = 6;

type Resolved = {
  width: number;
  height: number;
  radius: number;
  gravity: number;
  damping: number;
  launchSpeed: number;
  spawnRate: number;
  frameRate: number;
  seed: string;
  maxBalls: number;
  dt: number;
  frameInterval: number;
  maxTime: number;
};

type State = {
  config: Resolved;
  image: ImageBuffer;
  count: number;
  x: Float64Array;
  y: Float64Array;
  prevX: Float64Array;
  prevY: Float64Array;
  rng: () => number;
  emitter: number;
  spawnAcc: number;
  time: number;
  steps: number;
  settleTime: number;
  finished: boolean;
  frames: BallFrame[];
  animation: BallAnimation;
  gridW: number;
  gridH: number;
  gridHeads: Int32Array;
  gridNext: Int32Array;
  held: Float64Array;
};

export function MaxBalls(
  widthOrSize: number,
  heightOrRadius: number,
  radiusMaybe?: number,
): number {
  const width = widthOrSize;
  const height = radiusMaybe === undefined ? widthOrSize : heightOrRadius;
  const radius = radiusMaybe === undefined ? heightOrRadius : radiusMaybe;
  if (!(width > 0) || !(height > 0) || !(radius > 0)) {
    return 0;
  }
  const across = Math.floor(width / (2 * radius));
  const down = Math.floor(height / (2 * radius));
  if (across < 1 || down < 1) {
    return 0;
  }
  return Math.floor(across * down * 0.95);
}

export function SimulateBalls(
  image: ImageBuffer,
  options?: BallOptions,
): BallAnimation {
  const run = StartBalls(image, options);
  while (!run.Done()) {
    run.Step(240);
  }
  return run.Result();
}

export function StartBalls(image: ImageBuffer, options?: BallOptions): BallRun {
  const config = Resolve(options);
  const state = CreateState(image, config);
  return {
    width: config.width,
    height: config.height,
    size: config.width,
    radius: config.radius,
    Step(budget: number) {
      const steps = Math.max(0, Math.floor(Finite(budget, 0)));
      for (let i = 0; i < steps && !state.finished; i++) {
        Advance(state);
      }
    },
    Done() {
      return state.finished;
    },
    Positions() {
      return Snapshot(state);
    },
    Result() {
      Finish(state);
      return state.animation;
    },
  };
}

function Finite(value: number | undefined, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function Resolve(options?: BallOptions): Resolved {
  const fallback = Math.max(1, Finite(options?.size, DefaultSize));
  const width = Math.max(1, Finite(options?.width, fallback));
  const height = Math.max(1, Finite(options?.height, fallback));
  const radius = Math.min(
    Math.min(width, height) / 2,
    Math.max(0.25, Finite(options?.radius, DefaultRadius)),
  );
  const gravity = Math.max(0, Finite(options?.gravity, 200));
  const damping = Math.max(0, Finite(options?.damping, 0.6));
  const launchSpeed = Math.max(0, Finite(options?.launchSpeed, 36));
  const spawnRate = Math.max(0.01, Finite(options?.spawnRate, 96));
  const frameRate = Math.min(
    PhysicsRate,
    Math.max(1, Finite(options?.frameRate, 30)),
  );
  const seed = options?.seed ?? "verlet";
  const maxBalls = MaxBalls(width, height, radius);
  const dt = 1 / PhysicsRate;
  return {
    width,
    height,
    radius,
    gravity,
    damping,
    launchSpeed,
    spawnRate,
    frameRate,
    seed,
    maxBalls,
    dt,
    frameInterval: Math.max(1, Math.round(PhysicsRate / frameRate)),
    maxTime: maxBalls / spawnRate + 18,
  };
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

function CreateState(image: ImageBuffer, config: Resolved): State {
  const minDist = config.radius * 2;
  const gridW = Math.ceil(config.width / minDist) + 2;
  const gridH = Math.ceil(config.height / minDist) + 2;
  const capacity = Math.max(8, config.maxBalls);
  const state: State = {
    config,
    image,
    count: 0,
    x: new Float64Array(capacity),
    y: new Float64Array(capacity),
    prevX: new Float64Array(capacity),
    prevY: new Float64Array(capacity),
    rng: Mulberry32(HashSeed(config.seed)),
    emitter: 0,
    spawnAcc: 1 / config.spawnRate,
    time: 0,
    steps: 0,
    settleTime: 0,
    finished: false,
    frames: [],
    animation: {
      width: config.width,
      height: config.height,
      size: config.width,
      radius: config.radius,
      colors: [],
      frames: [],
    },
    gridW,
    gridH,
    gridHeads: new Int32Array(gridW * gridH),
    gridNext: new Int32Array(capacity),
    held: new Float64Array(capacity * 2),
  };
  state.animation.frames = state.frames;
  Capture(state);
  if (config.maxBalls === 0) {
    Finish(state);
  }
  return state;
}

function Advance(state: State) {
  const { config } = state;
  const interval = 1 / config.spawnRate;
  if (state.count < config.maxBalls) {
    state.spawnAcc += config.dt;
    while (state.count < config.maxBalls && state.spawnAcc >= interval) {
      Spawn(state);
      state.spawnAcc -= interval;
    }
  }

  Remember(state);
  const radial = state.count < config.maxBalls;
  const damping = radial
    ? config.damping
    : Math.max(config.damping, SettleDamping);
  const drag = Math.exp(-damping * config.dt);
  const gStep = config.gravity * config.dt * config.dt;
  const cx = config.width * 0.5;
  const cy = config.height * 0.5;
  const { x, y, prevX, prevY, count } = state;
  for (let i = 0; i < count; i++) {
    const px = x[i] ?? 0;
    const py = y[i] ?? 0;
    const vx = (px - (prevX[i] ?? px)) * drag;
    const vy = (py - (prevY[i] ?? py)) * drag;
    let gx = 0;
    let gy = 0;
    // Only pull toward center while spawning. After that: no gravity, just drag.
    if (radial) {
      const dx = cx - px;
      const dy = cy - py;
      const dist = Math.hypot(dx, dy);
      if (dist > 1e-8) {
        const scale = gStep / dist;
        gx = dx * scale;
        gy = dy * scale;
      }
    }
    prevX[i] = px;
    prevY[i] = py;
    x[i] = px + vx + gx;
    y[i] = py + vy + gy;
  }

  Relax(state, radial);
  CapSpeeds(state);

  state.steps += 1;
  state.time = state.steps * config.dt;
  if (state.steps % config.frameInterval === 0) {
    Capture(state);
  }

  const full = state.count >= config.maxBalls;
  if (!full) {
    state.settleTime = 0;
    if (state.time >= config.maxTime) {
      Finish(state);
    }
    return;
  }

  if (Shift(state) <= CalmShift) {
    state.settleTime += config.dt;
  } else {
    state.settleTime = 0;
  }
  if (state.settleTime >= CalmHold || state.time >= config.maxTime) {
    Finish(state);
  }
}

function CapSpeeds(state: State) {
  const launch = state.config.launchSpeed;
  const limit = Math.max(launch, MaxSpeedFactor * state.config.radius);
  const maxStep = limit * state.config.dt;
  const { x, y, prevX, prevY, count } = state;
  for (let i = 0; i < count; i++) {
    const px = x[i] ?? 0;
    const py = y[i] ?? 0;
    const vx = px - (prevX[i] ?? px);
    const vy = py - (prevY[i] ?? py);
    const speed = Math.hypot(vx, vy);
    if (speed <= maxStep || speed < 1e-8) {
      continue;
    }
    const scale = maxStep / speed;
    prevX[i] = px - vx * scale;
    prevY[i] = py - vy * scale;
  }
}

function Remember(state: State) {
  const { count, x, y } = state;
  if (state.held.length < count * 2) {
    state.held = new Float64Array(count * 2);
  }
  for (let i = 0; i < count; i++) {
    state.held[i * 2] = x[i] ?? 0;
    state.held[i * 2 + 1] = y[i] ?? 0;
  }
}

function Shift(state: State): number {
  let shift = 0;
  const { count, x, y, held } = state;
  for (let i = 0; i < count; i++) {
    const px = x[i] ?? 0;
    const py = y[i] ?? 0;
    const moved = Math.hypot(
      px - (held[i * 2] ?? px),
      py - (held[i * 2 + 1] ?? py),
    );
    if (moved > shift) {
      shift = moved;
    }
  }
  return shift;
}

function Spawn(state: State) {
  const { width, height, radius, launchSpeed, dt } = state.config;
  const corner = state.emitter % EmitterCount;
  state.emitter += 1;
  const minX = radius;
  const maxX = width - radius;
  const minY = radius;
  const maxY = height - radius;
  // y increases up. Corners + mid-left/right walls, all firing inward.
  const midY = height * 0.5;
  let sx = minX;
  let sy = maxY;
  let vx = launchSpeed;
  let vy = 0;
  if (corner === 0) {
    // Top-left → right
    sx = minX;
    sy = maxY;
    vx = launchSpeed;
    vy = 0;
  } else if (corner === 1) {
    // Top-right → left
    sx = maxX;
    sy = maxY;
    vx = -launchSpeed;
    vy = 0;
  } else if (corner === 2) {
    // Bottom-right → up
    sx = maxX;
    sy = minY;
    vx = 0;
    vy = launchSpeed;
  } else if (corner === 3) {
    // Bottom-left → up
    sx = minX;
    sy = minY;
    vx = 0;
    vy = launchSpeed;
  } else if (corner === 4) {
    // Left wall → right
    sx = minX;
    sy = midY;
    vx = launchSpeed;
    vy = 0;
  } else {
    // Right wall → left
    sx = maxX;
    sy = midY;
    vx = -launchSpeed;
    vy = 0;
  }
  const i = state.count;
  if (i >= state.x.length) {
    GrowBalls(state, i + 1);
  }
  state.x[i] = sx;
  state.y[i] = sy;
  state.prevX[i] = sx - vx * dt;
  state.prevY[i] = sy - vy * dt;
  state.count = i + 1;
}

function GrowBalls(state: State, need: number) {
  const capacity = Math.max(need, state.x.length * 2);
  const grow = (from: Float64Array) => {
    const next = new Float64Array(capacity);
    next.set(from);
    return next;
  };
  state.x = grow(state.x);
  state.y = grow(state.y);
  state.prevX = grow(state.prevX);
  state.prevY = grow(state.prevY);
  const nextLinks = new Int32Array(capacity);
  nextLinks.set(state.gridNext);
  state.gridNext = nextLinks;
}

function Relax(state: State, radial: boolean) {
  const { radius, width, height } = state.config;
  const minDist = radius * 2;
  const passes = radial ? PassesSpawn : PassesSettle;
  const { gridW, gridH, gridHeads, count, x, y } = state;
  for (let pass = 0; pass < passes; pass++) {
    FillGrid(state, minDist);
    const gridNext = state.gridNext;
    let pushed = 0;
    for (let i = 0; i < count; i++) {
      const ax = x[i] ?? 0;
      const ay = y[i] ?? 0;
      const cx = CellCoord(ax, minDist, gridW);
      const cy = CellCoord(ay, minDist, gridH);
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const nx = cx + ox;
          const ny = cy + oy;
          if (nx < 0 || ny < 0 || nx >= gridW || ny >= gridH) {
            continue;
          }
          let j = gridHeads[ny * gridW + nx] ?? -1;
          while (j >= 0) {
            if (j > i) {
              pushed = Math.max(
                pushed,
                PushApart(state, i, j, minDist, width, height, radial),
              );
            }
            j = gridNext[j] ?? -1;
          }
        }
      }
    }
    for (let i = 0; i < count; i++) {
      ClampWalls(state, i, radius, width, height);
    }
    if (pushed <= 1e-4) {
      break;
    }
  }
  for (let i = 0; i < count; i++) {
    BounceWalls(state, i, radius, width, height);
  }
}

function PushApart(
  state: State,
  indexA: number,
  indexB: number,
  minDist: number,
  width: number,
  height: number,
  radial: boolean,
): number {
  const { x, y, prevX, prevY } = state;
  const ax = x[indexA] ?? 0;
  const ay = y[indexA] ?? 0;
  const bx = x[indexB] ?? 0;
  const by = y[indexB] ?? 0;
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy);
  let nx = 0;
  let ny = 1;
  if (dist < 1e-6) {
    const angle = (indexA * 2.399963 + indexB) % (Math.PI * 2);
    nx = Math.cos(angle);
    ny = Math.sin(angle);
  } else {
    nx = dx / dist;
    ny = dy / dist;
  }
  const cx = width * 0.5;
  const cy = height * 0.5;
  if (radial) {
    const mx = (ax + bx) * 0.5;
    const my = (ay + by) * 0.5;
    const ox = mx - cx;
    const oy = my - cy;
    const out = Math.hypot(ox, oy);
    if (out > 1e-8) {
      nx += (ox / out) * 0.28;
      ny += (oy / out) * 0.28;
    } else {
      ny += 0.28;
    }
  }
  const len = Math.hypot(nx, ny);
  if (len > 1e-8) {
    nx /= len;
    ny /= len;
  }
  const gap = minDist - Slop - dist;
  if (gap <= 0) {
    return 0;
  }
  let shareA = 0.5;
  if (radial) {
    const distA = Math.hypot(ax - cx, ay - cy);
    const distB = Math.hypot(bx - cx, by - cy);
    const aSupport = distA < distB || (distA === distB && indexA < indexB);
    shareA = aSupport ? 0.35 : 0.65;
  }
  const shareB = 1 - shareA;
  const moveA = gap * shareA;
  const moveB = gap * shareB;
  x[indexA] = ax - nx * moveA;
  prevX[indexA] = (prevX[indexA] ?? ax) - nx * moveA;
  y[indexA] = ay - ny * moveA;
  prevY[indexA] = (prevY[indexA] ?? ay) - ny * moveA;
  x[indexB] = bx + nx * moveB;
  prevX[indexB] = (prevX[indexB] ?? bx) + nx * moveB;
  y[indexB] = by + ny * moveB;
  prevY[indexB] = (prevY[indexB] ?? by) + ny * moveB;
  return gap;
}

function CellCoord(value: number, minDist: number, extent: number): number {
  const cell = Math.floor(value / minDist) + 1;
  if (cell < 0) {
    return 0;
  }
  if (cell >= extent) {
    return extent - 1;
  }
  return cell;
}

function FillGrid(state: State, minDist: number) {
  const { count, x, y, gridW, gridH, gridHeads, gridNext } = state;
  if (gridNext.length < count) {
    state.gridNext = new Int32Array(count);
  }
  gridHeads.fill(-1);
  for (let i = 0; i < count; i++) {
    const cx = CellCoord(x[i] ?? 0, minDist, gridW);
    const cy = CellCoord(y[i] ?? 0, minDist, gridH);
    const cell = cy * gridW + cx;
    gridNext[i] = gridHeads[cell] ?? -1;
    gridHeads[cell] = i;
  }
}

function ClampWalls(
  state: State,
  i: number,
  radius: number,
  width: number,
  height: number,
) {
  const minX = radius;
  const maxX = width - radius;
  const minY = radius;
  const maxY = height - radius;
  const { x, y, prevX, prevY } = state;
  let px = x[i] ?? 0;
  let py = y[i] ?? 0;
  if (px < minX) {
    prevX[i] = (prevX[i] ?? px) + (minX - px);
    px = minX;
    x[i] = px;
  } else if (px > maxX) {
    prevX[i] = (prevX[i] ?? px) + (maxX - px);
    px = maxX;
    x[i] = px;
  }
  if (py < minY) {
    prevY[i] = (prevY[i] ?? py) + (minY - py);
    py = minY;
    y[i] = py;
  } else if (py > maxY) {
    prevY[i] = (prevY[i] ?? py) + (maxY - py);
    py = maxY;
    y[i] = py;
  }
}

function BounceWalls(
  state: State,
  i: number,
  radius: number,
  width: number,
  height: number,
) {
  const minX = radius;
  const maxX = width - radius;
  const minY = radius;
  const maxY = height - radius;
  const { x, y, prevX, prevY } = state;
  let px = x[i] ?? 0;
  let py = y[i] ?? 0;
  if (px <= minX) {
    const vx = px - (prevX[i] ?? px);
    px = minX;
    x[i] = px;
    prevX[i] = vx < 0 ? minX + Bounce * vx : minX;
  } else if (px >= maxX) {
    const vx = px - (prevX[i] ?? px);
    px = maxX;
    x[i] = px;
    prevX[i] = vx > 0 ? maxX + Bounce * vx : maxX;
  }
  if (py <= minY) {
    const vy = py - (prevY[i] ?? py);
    py = minY;
    y[i] = py;
    prevY[i] = vy < 0 ? minY + Bounce * vy : minY;
  } else if (py >= maxY) {
    const vy = py - (prevY[i] ?? py);
    py = maxY;
    y[i] = py;
    prevY[i] = vy > 0 ? maxY + Bounce * vy : maxY;
  }
}

function Snapshot(state: State): Float32Array {
  const { count, x, y } = state;
  const positions = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    positions[i * 2] = x[i] ?? 0;
    positions[i * 2 + 1] = y[i] ?? 0;
  }
  return positions;
}

function Capture(state: State) {
  state.frames.push({
    time: state.time,
    count: state.count,
    positions: Snapshot(state),
  });
}

function Finish(state: State) {
  if (state.finished) {
    return;
  }
  const positions = Snapshot(state);
  const last = state.frames[state.frames.length - 1];
  if (last && last.count === state.count && last.time === state.time) {
    last.positions.set(positions);
  } else {
    state.frames.push({
      time: state.time,
      count: state.count,
      positions,
    });
  }
  const frame = state.frames[state.frames.length - 1];
  const colors: BallColor[] = [];
  const count = frame?.count ?? 0;
  const samples = frame?.positions;
  for (let i = 0; i < count; i++) {
    colors.push(
      Sample(
        state.image,
        samples?.[i * 2] ?? 0,
        samples?.[i * 2 + 1] ?? 0,
        state.config.width,
        state.config.height,
      ),
    );
  }
  state.animation = {
    width: state.config.width,
    height: state.config.height,
    size: state.config.width,
    radius: state.config.radius,
    colors,
    frames: state.frames,
  };
  state.finished = true;
}

function Sample(
  image: ImageBuffer,
  x: number,
  y: number,
  width: number,
  height: number,
): BallColor {
  if (image.width < 1 || image.height < 1 || width <= 0 || height <= 0) {
    return { r: 0, g: 0, b: 0, a: 255 };
  }
  const u = Math.min(1, Math.max(0, x / width));
  const v = Math.min(1, Math.max(0, y / height));
  const ix = Math.min(image.width - 1, Math.floor(u * image.width));
  // Sim y points up. Image rows point down.
  const iy = Math.min(image.height - 1, Math.floor((1 - v) * image.height));
  const index = (iy * image.width + ix) * 4;
  return {
    r: image.data[index] ?? 0,
    g: image.data[index + 1] ?? 0,
    b: image.data[index + 2] ?? 0,
    a: image.data[index + 3] ?? 255,
  };
}
