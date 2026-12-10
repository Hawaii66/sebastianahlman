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
  /** Sim bounds width. */
  width: number;
  /** Sim bounds height. */
  height: number;
  /**
   * Square side when width === height.
   * Kept for older callers; prefer width/height.
   */
  size: number;
  radius: number;
  colors: BallColor[];
  frames: BallFrame[];
};

export type BallOptions = {
  /**
   * Square side length. Used when width/height are omitted.
   * Ignored for an axis if that axis is set explicitly.
   */
  size?: number;
  /** World width. Defaults to size (or 100). */
  width?: number;
  /** World height. Defaults to size (or 100). */
  height?: number;
  /** Ball radius. */
  radius?: number;
  /** Acceleration toward the box center while spawning. Off once full. */
  gravity?: number;
  /** Velocity lost per second while spawning. Settle uses a higher floor. */
  damping?: number;
  launchSpeed?: number;
  /** Balls spawned per second across the corner and side emitters. */
  spawnRate?: number;
  seed?: string;
  /** Recorded frames per second of sim time (default 30). */
  frameRate?: number;
};

export type BallRun = {
  readonly width: number;
  readonly height: number;
  /** Same as width when square; prefer width/height. */
  readonly size: number;
  readonly radius: number;
  Step(budget: number): void;
  Done(): boolean;
  /** Live positions, interleaved x, y. Length is count * 2. */
  Positions(): Float32Array;
  Result(): BallAnimation;
};
