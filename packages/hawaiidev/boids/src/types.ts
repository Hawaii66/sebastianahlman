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

export type BoidsOptions = {
  size: Size;
  count: number;
  steering: SteeringConfig;
  /** Repeats the same initial layout. Omit for a new random flock. */
  seed?: string;
  /** When set, separation and alignment take turns. */
  cycle?: CycleConfig | null;
};

export type Boid = {
  position: Vec3;
  velocity: Vec3;
};

export type Flock = {
  boids: Boid[];
  size: Size;
  /** Baseline steering. A cycle modulates a copy of this each step. */
  steering: SteeringConfig;
  time: number;
  cycle: CycleConfig | null;
};
