export type Size = {
  width: number;
  height: number;
  depth: number;
};

export type Vec3 = {
  x: number;
  y: number;
  z: number;
};

/** One Reynolds steering rule. Radius is the neighborhood distance. */
export type Rule = {
  weight: number;
  radius: number;
};

/** Steer back inside the volume when a boid enters the outer margin. */
export type BoundsRule = {
  weight: number;
  margin: number;
};

export type SteeringConfig = {
  separation: Rule;
  alignment: Rule;
  cohesion: Rule;
  /** Push away from other families. Same-family neighbors ignore this. */
  avoid: Rule;
  bounds: BoundsRule;
  /** How strongly flight is pulled toward the horizontal plane. */
  level: number;
  maxSpeed: number;
  maxForce: number;
  minSpeed: number;
};

/** Schools, scatters, and sometimes lands. The order is chosen as it runs. */
export type CycleConfig = {
  /** Scales how long a visit to each mood lasts, in seconds at 30. */
  period: number;
};

/** Height of the ground at a horizontal position. Used to avoid and land on a mesh. */
export type GroundSample = (x: number, z: number) => number;

/** True where the mesh is water, so a boid keeps flying instead of landing. */
export type WaterSample = (x: number, z: number) => boolean;

export type BoidsOptions = {
  size: Size;
  count: number;
  /**
   * Counts per family. When set, total boids is the sum and `count` is ignored.
   * Omit for a single family of `count` boids.
   */
  families?: number[];
  steering: SteeringConfig;
  /** Repeats the same initial layout. Omit for a new random flock. */
  seed?: string;
  /** When set, separation and alignment take turns. */
  cycle?: CycleConfig | null;
  /** When set, the flock treats this surface as the ground. */
  ground?: GroundSample;
  /** When set, boids over water stay airborne through a landing. */
  water?: WaterSample;
  /**
   * Soft ceiling. Takeoff may climb past it, up to size.height, until landing.
   */
  cruiseHeight?: number;
};

export type Boid = {
  position: Vec3;
  velocity: Vec3;
  /** Species id. Same family flocks; other families only avoid. */
  family: number;
};

export type Flock = {
  boids: Boid[];
  size: Size;
  /** Baseline steering. A cycle modulates a copy of this each step. */
  steering: SteeringConfig;
  time: number;
  cycle: CycleConfig | null;
  /** Null keeps the flat floor. Otherwise each boid lands on this surface. */
  ground: GroundSample | null;
  /** Null lets every boid land. Otherwise water cells are skipped. */
  water: WaterSample | null;
  /** Null uses size.height as the only ceiling. */
  cruiseHeight: number | null;
};
