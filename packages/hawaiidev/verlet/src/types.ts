export type ImageBuffer = {
  width: number;
  height: number;
  /** RGBA bytes, length width * height * 4. */
  data: Uint8ClampedArray;
};

export type BallColor = {
  r: number;
  g: number;
  b: number;
  a: number;
};

export type BallFrame = {
  /** Seconds since the first spawn. */
  time: number;
  count: number;
  /** Interleaved x, y. Length is count * 2. */
  positions: Float32Array;
};

export type BallAnimation = {
  size: number;
  radius: number;
  colors: BallColor[];
  frames: BallFrame[];
};

export type BallOptions = {
  /** Square side length. */
  size?: number;
  /** Ball radius. */
  radius?: number;
  /** Acceleration toward the box center. */
  gravity?: number;
  /** Velocity lost per second. Higher settles sooner. */
  damping?: number;
  launchSpeed?: number;
  /** Balls spawned per second across the four corner emitters. */
  spawnRate?: number;
  seed?: string;
  /** Recorded frames per second of sim time (default 30). */
  frameRate?: number;
};

export type BallRun = {
  readonly size: number;
  readonly radius: number;
  Step(budget: number): void;
  Done(): boolean;
  /** Live positions, interleaved x, y. Length is count * 2. */
  Positions(): Float32Array;
  Result(): BallAnimation;
};
