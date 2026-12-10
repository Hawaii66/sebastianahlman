import { describe, expect, it } from "vitest";
import {
  ApplySteering,
  BoidsConfigs,
  CreateFlock,
  type CyclePhase,
  FlockPhase,
  ModulateSteering,
  NextFlight,
  StepFlock,
} from "./index";
import type { Flock, SteeringConfig } from "./types";

const Volume = { width: 100, height: 80, depth: 100 };

function Rules(patch?: Partial<SteeringConfig>): SteeringConfig {
  return {
    separation: { weight: 0, radius: 0 },
    alignment: { weight: 0, radius: 0 },
    cohesion: { weight: 0, radius: 0 },
    avoid: { weight: 0, radius: 0 },
    bounds: { weight: 0, margin: 0 },
    level: 0,
    maxSpeed: 8,
    maxForce: 6,
    minSpeed: 0,
    ...patch,
  };
}

function Distance(flock: Flock): number {
  const a = flock.boids[0]?.position;
  const b = flock.boids[1]?.position;
  if (!a || !b) {
    throw new Error("expected two boids");
  }
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function HeadingDot(flock: Flock): number {
  const a = flock.boids[0]?.velocity;
  const b = flock.boids[1]?.velocity;
  if (!a || !b) {
    throw new Error("expected two boids");
  }
  const al = Math.hypot(a.x, a.y, a.z);
  const bl = Math.hypot(b.x, b.y, b.z);
  return (a.x * b.x + a.y * b.y + a.z * b.z) / (al * bl);
}

function Place(steering: SteeringConfig, count = 2): Flock {
  return CreateFlock({
    size: Volume,
    count,
    seed: "test",
    steering,
  });
}

describe("CreateFlock", () => {
  it("uses the requested count and keeps boids inside the volume", () => {
    const flock = CreateFlock({
      ...BoidsConfigs[0].value(),
      count: 25,
    });

    expect(flock.boids).toHaveLength(25);
    for (const boid of flock.boids) {
      expect(boid.position.x).toBeGreaterThanOrEqual(0);
      expect(boid.position.x).toBeLessThanOrEqual(flock.size.width);
      expect(boid.position.y).toBeGreaterThanOrEqual(0);
      expect(boid.position.y).toBeLessThanOrEqual(flock.size.height);
      expect(boid.position.z).toBeGreaterThanOrEqual(0);
      expect(boid.position.z).toBeLessThanOrEqual(flock.size.depth);
    }
  });

  it("repeats the same layout for a seed", () => {
    const options = BoidsConfigs[0].value();
    const a = CreateFlock(options);
    const b = CreateFlock(options);
    expect(a.boids[0]?.position).toEqual(b.boids[0]?.position);
    expect(a.boids[0]?.velocity).toEqual(b.boids[0]?.velocity);
  });

  it("assigns contiguous families from families counts", () => {
    const flock = CreateFlock({
      size: Volume,
      count: 0,
      families: [2, 3, 1],
      seed: "families",
      steering: Rules(),
    });
    expect(flock.boids).toHaveLength(6);
    expect(flock.boids.map((b) => b.family)).toEqual([0, 0, 1, 1, 1, 2]);
  });
});

describe("StepFlock", () => {
  it("separates neighbors, including across a grid cell boundary", () => {
    const flock = Place(
      Rules({
        separation: { weight: 1.5, radius: 10 },
      }),
    );
    const left = flock.boids[0];
    const right = flock.boids[1];
    if (!left || !right) {
      throw new Error("expected two boids");
    }
    left.position = { x: 9, y: 40, z: 40 };
    right.position = { x: 11, y: 40, z: 40 };
    left.velocity = { x: 0, y: 0, z: 0 };
    right.velocity = { x: 0, y: 0, z: 0 };

    const before = Distance(flock);
    for (let i = 0; i < 30; i++) {
      StepFlock(flock, 1 / 60);
    }
    expect(Distance(flock)).toBeGreaterThan(before + 1);
  });

  it("aligns headings of neighbors", () => {
    const flock = Place(
      Rules({
        alignment: { weight: 1, radius: 20 },
        maxSpeed: 8,
        maxForce: 4,
      }),
    );
    const a = flock.boids[0];
    const b = flock.boids[1];
    if (!a || !b) {
      throw new Error("expected two boids");
    }
    a.position = { x: 40, y: 40, z: 40 };
    b.position = { x: 42, y: 40, z: 40 };
    a.velocity = { x: 8, y: 0, z: 0 };
    b.velocity = { x: 0, y: 8, z: 0 };

    const before = HeadingDot(flock);
    for (let i = 0; i < 90; i++) {
      StepFlock(flock, 1 / 60);
    }
    expect(HeadingDot(flock)).toBeGreaterThan(before + 0.2);
  });

  it("pulls neighbors together", () => {
    const flock = Place(
      Rules({
        cohesion: { weight: 1, radius: 100 },
        maxSpeed: 10,
        maxForce: 5,
      }),
    );
    const a = flock.boids[0];
    const b = flock.boids[1];
    if (!a || !b) {
      throw new Error("expected two boids");
    }
    a.position = { x: 20, y: 40, z: 40 };
    b.position = { x: 80, y: 40, z: 40 };
    a.velocity = { x: 0, y: 0, z: 0 };
    b.velocity = { x: 0, y: 0, z: 0 };

    const before = Distance(flock);
    for (let i = 0; i < 60; i++) {
      StepFlock(flock, 1 / 60);
    }
    expect(Distance(flock)).toBeLessThan(before - 5);
  });

  it("pushes other families apart", () => {
    const flock = CreateFlock({
      size: Volume,
      count: 0,
      families: [1, 1],
      seed: "avoid",
      steering: Rules({
        avoid: { weight: 2, radius: 20 },
        maxSpeed: 8,
        maxForce: 6,
      }),
    });
    const a = flock.boids[0];
    const b = flock.boids[1];
    if (!a || !b) {
      throw new Error("expected two boids");
    }
    a.position = { x: 40, y: 40, z: 40 };
    b.position = { x: 42, y: 40, z: 40 };
    a.velocity = { x: 0, y: 0, z: 0 };
    b.velocity = { x: 0, y: 0, z: 0 };

    const before = Distance(flock);
    for (let i = 0; i < 30; i++) {
      StepFlock(flock, 1 / 60);
    }
    expect(Distance(flock)).toBeGreaterThan(before + 1);
  });

  it("still aligns within a family", () => {
    const flock = CreateFlock({
      size: Volume,
      count: 0,
      families: [2],
      seed: "same-align",
      steering: Rules({
        alignment: { weight: 1, radius: 20 },
        maxSpeed: 8,
        maxForce: 4,
      }),
    });
    const a = flock.boids[0];
    const b = flock.boids[1];
    if (!a || !b) {
      throw new Error("expected two boids");
    }
    a.position = { x: 40, y: 40, z: 40 };
    b.position = { x: 42, y: 40, z: 40 };
    a.velocity = { x: 8, y: 0, z: 0 };
    b.velocity = { x: 0, y: 8, z: 0 };

    const before = HeadingDot(flock);
    for (let i = 0; i < 90; i++) {
      StepFlock(flock, 1 / 60);
    }
    expect(HeadingDot(flock)).toBeGreaterThan(before + 0.2);
  });

  it("ignores alignment from another family", () => {
    const flock = CreateFlock({
      size: Volume,
      count: 0,
      families: [1, 1],
      seed: "cross-align",
      steering: Rules({
        alignment: { weight: 1, radius: 20 },
        maxSpeed: 8,
        maxForce: 4,
        minSpeed: 8,
      }),
    });
    const a = flock.boids[0];
    const b = flock.boids[1];
    if (!a || !b) {
      throw new Error("expected two boids");
    }
    a.position = { x: 40, y: 40, z: 40 };
    b.position = { x: 42, y: 40, z: 40 };
    a.velocity = { x: 8, y: 0, z: 0 };
    b.velocity = { x: 0, y: 8, z: 0 };

    const before = HeadingDot(flock);
    for (let i = 0; i < 90; i++) {
      StepFlock(flock, 1 / 60);
    }
    expect(HeadingDot(flock)).toBeLessThan(before + 0.05);
  });

  it("turns around before leaving the volume", () => {
    const flock = Place(
      Rules({
        bounds: { weight: 4, margin: 30 },
        maxSpeed: 10,
        maxForce: 8,
      }),
      1,
    );
    const boid = flock.boids[0];
    if (!boid) {
      throw new Error("expected a boid");
    }
    boid.position = { x: 8, y: 40, z: 40 };
    boid.velocity = { x: -10, y: 0, z: 0 };

    for (let i = 0; i < 180; i++) {
      StepFlock(flock, 1 / 60);
    }
    expect(boid.velocity.x).toBeGreaterThan(0);
    expect(boid.position.x).toBeGreaterThanOrEqual(0);
    expect(boid.position.x).toBeLessThanOrEqual(flock.size.width);
  });

  it("keeps a preset flock inside the volume", () => {
    const flock = CreateFlock({ ...BoidsConfigs[0].value(), count: 40 });
    for (let i = 0; i < 600; i++) {
      StepFlock(flock, 1 / 60);
    }
    for (const boid of flock.boids) {
      expect(boid.position.x).toBeGreaterThanOrEqual(0);
      expect(boid.position.x).toBeLessThanOrEqual(flock.size.width);
      expect(boid.position.y).toBeGreaterThanOrEqual(0);
      expect(boid.position.y).toBeLessThanOrEqual(flock.size.height);
      expect(boid.position.z).toBeGreaterThanOrEqual(0);
      expect(boid.position.z).toBeLessThanOrEqual(flock.size.depth);
      expect(Number.isFinite(boid.velocity.x)).toBe(true);
      expect(Number.isFinite(boid.velocity.y)).toBe(true);
      expect(Number.isFinite(boid.velocity.z)).toBe(true);
    }
  });

  it("coasts in a straight line after steering is cleared", () => {
    const flock = Place(Rules());
    const boid = flock.boids[0];
    if (!boid) {
      throw new Error("expected a boid");
    }
    boid.position = { x: 50, y: 40, z: 50 };
    boid.velocity = { x: 4, y: 0, z: 0 };
    ApplySteering(flock, Rules());
    StepFlock(flock, 1 / 60);
    expect(boid.velocity.x).toBeCloseTo(4);
    expect(boid.position.x).toBeCloseTo(50 + 4 / 60);
  });

  it("flattens a climb into horizontal flight", () => {
    const flock = Place(
      Rules({
        level: 2,
        maxSpeed: 10,
        maxForce: 8,
      }),
      1,
    );
    const boid = flock.boids[0];
    if (!boid) {
      throw new Error("expected a boid");
    }
    boid.position = { x: 50, y: 40, z: 50 };
    boid.velocity = { x: 6, y: 8, z: 0 };

    for (let i = 0; i < 90; i++) {
      StepFlock(flock, 1 / 60);
    }

    const horizontal = Math.hypot(boid.velocity.x, boid.velocity.z);
    expect(Math.abs(boid.velocity.y)).toBeLessThan(horizontal * 0.35);
    expect(horizontal).toBeGreaterThan(6);
  });
});

function Spread(flock: Flock): number {
  const count = flock.boids.length;
  let x = 0;
  let y = 0;
  let z = 0;
  for (const boid of flock.boids) {
    x += boid.position.x;
    y += boid.position.y;
    z += boid.position.z;
  }
  x /= count;
  y /= count;
  z /= count;
  let total = 0;
  for (const boid of flock.boids) {
    const dx = boid.position.x - x;
    const dy = boid.position.y - y;
    const dz = boid.position.z - z;
    total += dx * dx + dy * dy + dz * dz;
  }
  return Math.sqrt(total / count);
}

function Reach(phase: CyclePhase, seed: string): Flock {
  const options = BoidsConfigs[0]?.value();
  if (!options) {
    throw new Error("missing preset");
  }
  for (let n = 0; n < 24; n++) {
    const flock = CreateFlock({
      size: options.size,
      count: 16,
      seed: `${seed}-${n}`,
      steering: options.steering,
      cycle: { period: 30 },
    });
    let guard = 0;
    while (FlockPhase(flock) !== phase && guard < 6000) {
      StepFlock(flock, 1 / 60);
      guard += 1;
    }
    if (FlockPhase(flock) === phase) {
      return flock;
    }
  }
  throw new Error(`never reached ${phase}`);
}

function ClusterAt(flock: Flock) {
  for (let i = 0; i < flock.boids.length; i++) {
    const boid = flock.boids[i];
    if (!boid) {
      continue;
    }
    boid.position = {
      x: 46 + (i % 4) * 1.2,
      y: 28,
      z: 46 + Math.floor(i / 4) * 1.2,
    };
    boid.velocity = { x: 8, y: 1, z: 3 };
  }
}

describe("steering cycle", () => {
  const base = Rules({
    separation: { weight: 1, radius: 10 },
    alignment: { weight: 1, radius: 10 },
    cohesion: { weight: 1, radius: 10 },
  });

  it("starts on alignment and later favors separation", () => {
    const aligned = ModulateSteering(base, 1);
    const scattered = ModulateSteering(base, 0);
    expect(aligned.alignment.weight).toBeGreaterThan(aligned.separation.weight);
    expect(scattered.separation.weight).toBeGreaterThan(
      scattered.alignment.weight,
    );
    expect(scattered.cohesion.weight).toBeLessThan(aligned.cohesion.weight);
    expect(aligned.avoid).toEqual(base.avoid);
    expect(scattered.avoid).toEqual(base.avoid);
  });

  it("swaps align and scatter more often than it lands", () => {
    expect(NextFlight("align", 0)).toBe("land");
    expect(NextFlight("align", 0.24)).toBe("land");
    expect(NextFlight("align", 0.25)).toBe("scatter");
    expect(NextFlight("scatter", 0)).toBe("land");
    expect(NextFlight("scatter", 0.5)).toBe("align");
    expect(NextFlight("land", 0.9)).toBe("scatter");

    let lands = 0;
    for (let n = 0; n < 40; n++) {
      const flock = CreateFlock({
        size: { width: 40, height: 40, depth: 40 },
        count: 1,
        seed: `order-${n}`,
        steering: Rules(),
        cycle: { period: 30 },
      });
      let guard = 0;
      while (
        (FlockPhase(flock) === "align" || FlockPhase(flock) === "shift") &&
        guard < 2000
      ) {
        StepFlock(flock, 0.05);
        guard += 1;
      }
      const phase = FlockPhase(flock);
      if (phase === "land") {
        lands += 1;
      } else {
        expect(phase).toBe("scatter");
      }
    }
    expect(lands).toBeGreaterThan(2);
    expect(lands).toBeLessThan(20);
  });

  it("refuses another landing for 20 seconds after takeoff", () => {
    const flock = Reach("takeoff", "land-gap");
    let guard = 0;
    while (FlockPhase(flock) === "takeoff" && guard < 4000) {
      StepFlock(flock, 0.05);
      guard += 1;
    }
    expect(FlockPhase(flock)).toBe("scatter");
    for (let i = 0; i < 19 / 0.05; i++) {
      StepFlock(flock, 0.05);
      const phase = FlockPhase(flock);
      expect(
        phase === "land" || phase === "ground" || phase === "takeoff",
      ).toBe(false);
    }
  });

  it("returns to scatter after landing", () => {
    const flock = Reach("land", "after-land");
    let guard = 0;
    while (
      (FlockPhase(flock) === "land" ||
        FlockPhase(flock) === "ground" ||
        FlockPhase(flock) === "takeoff") &&
      guard < 4000
    ) {
      StepFlock(flock, 0.05);
      guard += 1;
    }
    expect(FlockPhase(flock)).toBe("scatter");
  });

  it("keeps the stored steering fixed while the flock spreads", () => {
    const aligned = Reach("align", "spread-align");
    const scattered = Reach("scatter", "spread-scatter");
    ClusterAt(aligned);
    ClusterAt(scattered);
    const stored = aligned.steering.separation.weight;
    for (let i = 0; i < 36; i++) {
      StepFlock(aligned, 1 / 60);
      StepFlock(scattered, 1 / 60);
    }
    expect(aligned.steering.separation.weight).toBe(stored);
    expect(scattered.steering.separation.weight).toBe(stored);
    expect(FlockPhase(aligned)).toBe("align");
    expect(FlockPhase(scattered)).toBe("scatter");
    expect(Spread(scattered)).toBeGreaterThan(Spread(aligned) + 1);
  });

  it("lands, rests, and takes off together", () => {
    const period = 30;
    const flock = CreateFlock({
      size: { width: 80, height: 50, depth: 80 },
      count: 6,
      seed: "land",
      steering: Rules({
        level: 1,
        maxSpeed: 16,
        maxForce: 8,
        minSpeed: 4,
      }),
      cycle: { period },
    });
    for (let i = 0; i < flock.boids.length; i++) {
      const boid = flock.boids[i];
      if (!boid) {
        continue;
      }
      boid.position = { x: 20 + i * 6, y: 36, z: 24 + (i % 3) * 5 };
      boid.velocity = { x: 4, y: 0, z: 1 };
    }
    let guard = 0;
    while (FlockPhase(flock) !== "land" && guard < 8000) {
      StepFlock(flock, 1 / 60);
      guard += 1;
    }
    expect(FlockPhase(flock)).toBe("land");
    for (let i = 0; i < flock.boids.length; i++) {
      const boid = flock.boids[i];
      if (!boid) {
        continue;
      }
      boid.position = { x: 20 + i * 6, y: 36, z: 24 + (i % 3) * 5 };
      boid.velocity = { x: 4, y: 0, z: 1 };
    }
    while (FlockPhase(flock) === "land" && guard < 9000) {
      StepFlock(flock, 1 / 60);
      guard += 1;
    }
    for (const boid of flock.boids) {
      expect(boid.position.y).toBeLessThan(6);
    }
    expect(FlockPhase(flock)).toBe("ground");
    for (let i = 0; i < 90; i++) {
      StepFlock(flock, 1 / 60);
    }
    expect(FlockPhase(flock)).toBe("ground");
    const rested = flock.boids.map((boid) => boid.position.y);
    const parked = flock.boids.map((boid) => ({
      x: boid.position.x,
      z: boid.position.z,
    }));
    for (let i = 0; i < 30; i++) {
      StepFlock(flock, 1 / 60);
    }
    for (let i = 0; i < flock.boids.length; i++) {
      const boid = flock.boids[i];
      const spot = parked[i];
      if (!boid || !spot) {
        throw new Error("expected a resting boid");
      }
      expect(boid.position.y).toBeLessThan(3);
      expect(boid.velocity.y).toBe(0);
      expect(Math.hypot(boid.velocity.x, boid.velocity.z)).toBeCloseTo(1, 5);
      expect(boid.position.x).toBe(spot.x);
      expect(boid.position.z).toBe(spot.z);
    }
    for (let i = 0; i < 90; i++) {
      StepFlock(flock, 1 / 60);
    }
    for (let i = 0; i < flock.boids.length; i++) {
      const boid = flock.boids[i];
      const height = rested[i];
      if (!boid || height === undefined) {
        throw new Error("expected a resting boid");
      }
      expect(boid.position.y).toBeGreaterThan(height + 2);
      expect(boid.position.y).toBeLessThan(flock.size.height * 0.45);
    }
  });
});

describe("heightfield", () => {
  it("starts above the surface", () => {
    const flock = CreateFlock({
      size: { width: 40, height: 22, depth: 40 },
      count: 20,
      seed: "high",
      ground: () => 12,
      steering: Rules({ bounds: { weight: 1, margin: 4 } }),
    });
    for (const boid of flock.boids) {
      expect(boid.position.y).toBeGreaterThanOrEqual(12);
    }
  });

  it("stays above a wall instead of flying through it", () => {
    const ground = (x: number) => (x >= 36 ? 18 : 0);
    const flock = CreateFlock({
      size: { width: 80, height: 40, depth: 40 },
      count: 1,
      seed: "wall",
      ground,
      steering: Rules({
        level: 1.2,
        maxSpeed: 12,
        maxForce: 10,
        minSpeed: 6,
        bounds: { weight: 1, margin: 4 },
      }),
    });
    const boid = flock.boids[0];
    if (!boid) {
      throw new Error("expected a boid");
    }
    boid.position = { x: 8, y: 4, z: 20 };
    boid.velocity = { x: 12, y: 0, z: 0 };

    let crossed = false;
    for (let i = 0; i < 360; i++) {
      StepFlock(flock, 1 / 60);
      const surface = ground(boid.position.x);
      expect(boid.position.y).toBeGreaterThanOrEqual(surface - 1e-6);
      if (boid.position.x >= 36) {
        crossed = true;
        expect(boid.position.y).toBeGreaterThanOrEqual(18);
      }
    }
    expect(crossed).toBe(true);
  });

  it("lands on the heightfield", () => {
    const ground = (x: number) => (x < 40 ? 4 : 11);
    const flock = CreateFlock({
      size: { width: 80, height: 50, depth: 80 },
      count: 2,
      seed: "mesh-land",
      ground,
      steering: Rules({
        level: 1,
        maxSpeed: 16,
        maxForce: 8,
        minSpeed: 4,
      }),
      cycle: { period: 30 },
    });
    const first = flock.boids[0];
    const second = flock.boids[1];
    if (!first || !second) {
      throw new Error("expected two boids");
    }
    first.position = { x: 20, y: 36, z: 24 };
    first.velocity = { x: 4, y: 0, z: 1 };
    second.position = { x: 56, y: 36, z: 30 };
    second.velocity = { x: 4, y: 0, z: 1 };

    let guard = 0;
    while (FlockPhase(flock) !== "land" && guard < 8000) {
      StepFlock(flock, 1 / 60);
      guard += 1;
    }
    expect(FlockPhase(flock)).toBe("land");
    first.position = { x: 20, y: 36, z: 24 };
    first.velocity = { x: 2, y: 0, z: 0 };
    second.position = { x: 56, y: 36, z: 30 };
    second.velocity = { x: 2, y: 0, z: 0 };
    while (FlockPhase(flock) === "land" && guard < 9000) {
      StepFlock(flock, 1 / 60);
      guard += 1;
    }
    expect(FlockPhase(flock)).toBe("ground");
    for (let i = 0; i < 90; i++) {
      StepFlock(flock, 1 / 60);
    }
    for (const boid of flock.boids) {
      expect(boid.position.y).toBeCloseTo(ground(boid.position.x), 5);
      expect(boid.velocity.y).toBe(0);
      expect(Math.hypot(boid.velocity.x, boid.velocity.z)).toBeCloseTo(1, 5);
    }
  });

  it("keeps flying over water instead of landing", () => {
    const ground = (x: number) => (x < 40 ? 0 : 6);
    const flock = CreateFlock({
      size: { width: 80, height: 40, depth: 80 },
      count: 2,
      seed: "water",
      ground,
      water: (x) => x < 40,
      steering: Rules({
        level: 1,
        maxSpeed: 12,
        maxForce: 8,
        minSpeed: 4,
        bounds: { weight: 1, margin: 4 },
      }),
      cycle: { period: 30 },
    });
    const overWater = flock.boids[0];
    const overLand = flock.boids[1];
    if (!overWater || !overLand) {
      throw new Error("expected two boids");
    }
    overWater.position = { x: 16, y: 24, z: 20 };
    overWater.velocity = { x: 0, y: 0, z: 4 };
    overLand.position = { x: 58, y: 24, z: 20 };
    overLand.velocity = { x: 0, y: 0, z: 2 };

    let guard = 0;
    while (FlockPhase(flock) !== "land" && guard < 8000) {
      StepFlock(flock, 1 / 60);
      guard += 1;
    }
    expect(FlockPhase(flock)).toBe("land");
    overWater.position = { x: 16, y: 24, z: 20 };
    overWater.velocity = { x: 0, y: 0, z: 4 };
    overLand.position = { x: 58, y: 24, z: 20 };
    overLand.velocity = { x: 0, y: 0, z: 2 };
    while (FlockPhase(flock) === "land" && guard < 9000) {
      StepFlock(flock, 1 / 60);
      guard += 1;
    }
    expect(FlockPhase(flock)).toBe("ground");
    for (let i = 0; i < 60; i++) {
      StepFlock(flock, 1 / 60);
    }
    expect(overLand.position.y).toBeCloseTo(6, 5);
    expect(overLand.velocity.y).toBe(0);
    expect(Math.hypot(overLand.velocity.x, overLand.velocity.z)).toBeCloseTo(
      1,
      5,
    );
    expect(overWater.position.x).toBeLessThan(40);
    expect(overWater.position.y).toBeGreaterThan(8);
    expect(
      Math.hypot(overWater.velocity.x, overWater.velocity.z),
    ).toBeGreaterThan(2);
  });

  it("turns back at the map edge", () => {
    const flock = CreateFlock({
      size: { width: 40, height: 20, depth: 40 },
      count: 1,
      seed: "edge",
      ground: () => 1,
      steering: Rules({
        bounds: { weight: 4, margin: 10 },
        maxSpeed: 10,
        maxForce: 8,
        minSpeed: 0,
      }),
    });
    const boid = flock.boids[0];
    if (!boid) {
      throw new Error("expected a boid");
    }
    boid.position = { x: 2, y: 8, z: 20 };
    boid.velocity = { x: -10, y: 0, z: 0 };

    for (let i = 0; i < 90; i++) {
      StepFlock(flock, 1 / 60);
    }

    expect(boid.velocity.x).toBeGreaterThan(0);
    expect(boid.position.x).toBeGreaterThanOrEqual(0);
    expect(boid.position.x).toBeLessThanOrEqual(40);
  });

  it("keeps cruise under the cap until takeoff climbs past it", () => {
    const flock = CreateFlock({
      size: { width: 40, height: 24, depth: 40 },
      count: 1,
      seed: "cruise",
      ground: () => 2,
      cruiseHeight: 6,
      steering: Rules({
        bounds: { weight: 2, margin: 4 },
        level: 1,
        maxSpeed: 10,
        maxForce: 8,
        minSpeed: 4,
      }),
      cycle: { period: 30 },
    });
    const boid = flock.boids[0];
    if (!boid) {
      throw new Error("expected a boid");
    }
    boid.position = { x: 20, y: 18, z: 20 };
    boid.velocity = { x: 4, y: 6, z: 0 };
    for (let i = 0; i < 20; i++) {
      StepFlock(flock, 1 / 60);
    }
    expect(boid.position.y).toBeLessThanOrEqual(6);

    let guard = 0;
    while (FlockPhase(flock) !== "takeoff" && guard < 8000) {
      StepFlock(flock, 1 / 60);
      guard += 1;
    }
    expect(FlockPhase(flock)).toBe("takeoff");
    boid.position = { x: 20, y: 5, z: 20 };
    boid.velocity = { x: 4, y: 10, z: 0 };
    let rose = false;
    while (FlockPhase(flock) === "takeoff" && guard < 9000) {
      StepFlock(flock, 1 / 60);
      if (boid.position.y > 6) {
        rose = true;
      }
      guard += 1;
    }
    expect(rose).toBe(true);
  });
});
