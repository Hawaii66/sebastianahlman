import type { BoidsOptions, Size, SteeringConfig } from "./types";

const Pond: Size = { width: 256, height: 60, depth: 256 };

function Options(
  seed: string,
  count: number,
  size: Size,
  steering: SteeringConfig,
): () => BoidsOptions {
  return () => ({
    seed,
    count,
    size: { ...size },
    steering: {
      separation: { ...steering.separation },
      alignment: { ...steering.alignment },
      cohesion: { ...steering.cohesion },
      avoid: { ...steering.avoid },
      bounds: { ...steering.bounds },
      level: steering.level,
      maxSpeed: steering.maxSpeed,
      maxForce: steering.maxForce,
      minSpeed: steering.minSpeed,
    },
  });
}

const Flock: SteeringConfig = {
  separation: { weight: 1.7, radius: 10 },
  alignment: { weight: 1.05, radius: 18 },
  cohesion: { weight: 0.9, radius: 22 },
  avoid: { weight: 1.8, radius: 22 },
  bounds: { weight: 2.4, margin: 12 },
  level: 1,
  maxSpeed: 16,
  maxForce: 7,
  minSpeed: 7,
};

export const BoidsConfigs: {
  key: string;
  value: () => BoidsOptions;
}[] = [{ key: "Flock", value: Options("flock", 300, Pond, Flock) }];
