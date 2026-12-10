import { describe, expect, it } from "vitest";
import { MaxBalls, SimulateBalls, StartBalls } from "./index";
import type { BallAnimation, BallOptions, ImageBuffer } from "./types";

const Pack: BallOptions = {
  size: 64,
  radius: 6,
  seed: "pack",
  spawnRate: 40,
  gravity: 2200,
  launchSpeed: 720,
  damping: 2.2,
};

function Solid(
  r: number,
  g: number,
  b: number,
  a = 255,
  width = 2,
  height = 2,
): ImageBuffer {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = a;
  }
  return { width, height, data };
}

function Split(): ImageBuffer {
  const data = new Uint8ClampedArray(2 * 4);
  data.set([255, 0, 0, 255, 0, 0, 255, 255]);
  return { width: 2, height: 1, data };
}

function Bands(): ImageBuffer {
  const data = new Uint8ClampedArray(2 * 4);
  data.set([0, 255, 0, 255, 0, 0, 255, 255]);
  return { width: 1, height: 2, data };
}

function Run(image: ImageBuffer, options?: BallOptions): BallAnimation {
  return SimulateBalls(image, options);
}

describe("MaxBalls", () => {
  it("caps a 100 square of radius 1.25 at 95% of a full square pack", () => {
    expect(MaxBalls(100, 1.25)).toBe(1520);
  });

  it("packs a rectangle by width and height", () => {
    expect(MaxBalls(200, 100, 1.25)).toBe(3040);
  });
});

describe("StartBalls", () => {
  it("uses a 100 square and radius 1.25 by default", () => {
    const run = StartBalls(Solid(0, 0, 0));
    expect(run.size).toBe(100);
    expect(run.radius).toBe(1.25);
    expect(MaxBalls(run.size, run.radius)).toBe(1520);
  });
});

describe("SimulateBalls", () => {
  it("keeps every ball inside the square", () => {
    const animation = Run(Solid(20, 20, 20), Pack);
    const limit = Pack.radius ?? 0;
    const size = Pack.size ?? 0;
    for (const frame of animation.frames) {
      for (let i = 0; i < frame.count; i++) {
        const x = frame.positions[i * 2] ?? 0;
        const y = frame.positions[i * 2 + 1] ?? 0;
        expect(x).toBeGreaterThanOrEqual(limit - 0.05);
        expect(x).toBeLessThanOrEqual(size - limit + 0.05);
        expect(y).toBeGreaterThanOrEqual(limit - 0.05);
        expect(y).toBeLessThanOrEqual(size - limit + 0.05);
      }
    }
  });

  it("keeps every ball inside a rectangle", () => {
    const options: BallOptions = {
      ...Pack,
      width: 96,
      height: 48,
      size: undefined,
    };
    const animation = Run(Solid(20, 20, 20), options);
    const limit = options.radius ?? 0;
    expect(animation.width).toBe(96);
    expect(animation.height).toBe(48);
    for (const frame of animation.frames) {
      for (let i = 0; i < frame.count; i++) {
        const x = frame.positions[i * 2] ?? 0;
        const y = frame.positions[i * 2 + 1] ?? 0;
        expect(x).toBeGreaterThanOrEqual(limit - 0.05);
        expect(x).toBeLessThanOrEqual(96 - limit + 0.05);
        expect(y).toBeGreaterThanOrEqual(limit - 0.05);
        expect(y).toBeLessThanOrEqual(48 - limit + 0.05);
      }
    }
  });

  it("spawns balls until the pack cap", () => {
    const animation = Run(Solid(0, 0, 0), {
      ...Pack,
      spawnRate: 8,
      launchSpeed: 5000,
    });
    const max = MaxBalls(Pack.size ?? 0, Pack.radius ?? 0);
    const birth = animation.frames.find((frame) => frame.count > 0);
    expect(birth).toBeDefined();
    const last = animation.frames[animation.frames.length - 1];
    expect(last?.count).toBe(max);
  });

  it("colors every ball from a solid image", () => {
    const animation = Run(Solid(240, 12, 80, 200), Pack);
    expect(animation.colors.length).toBeGreaterThan(0);
    for (const color of animation.colors) {
      expect(color).toEqual({ r: 240, g: 12, b: 80, a: 200 });
    }
  });

  it("colors balls from the side and height they rest on", () => {
    const animation = Run(Split(), Pack);
    const size = animation.size;
    const last = animation.frames[animation.frames.length - 1];
    expect(last?.count).toBe(animation.colors.length);
    let left = 0;
    let right = 0;
    for (let i = 0; i < animation.colors.length; i++) {
      const x = last?.positions[i * 2] ?? 0;
      const color = animation.colors[i];
      if (x / size < 0.5) {
        left += 1;
        expect(color).toEqual({ r: 255, g: 0, b: 0, a: 255 });
      } else {
        right += 1;
        expect(color).toEqual({ r: 0, g: 0, b: 255, a: 255 });
      }
    }
    expect(left).toBeGreaterThan(0);
    expect(right).toBeGreaterThan(0);

    const bands = Run(Bands(), Pack);
    const bandFrame = bands.frames[bands.frames.length - 1];
    for (let i = 0; i < bands.colors.length; i++) {
      const y = bandFrame?.positions[i * 2 + 1] ?? 0;
      const color = bands.colors[i];
      if (y / bands.size > 0.5) {
        expect(color).toEqual({ r: 0, g: 255, b: 0, a: 255 });
      } else {
        expect(color).toEqual({ r: 0, g: 0, b: 255, a: 255 });
      }
    }
  });

  it("samples colors from the last frame", () => {
    const animation = Run(Split(), Pack);
    const last = animation.frames[animation.frames.length - 1];
    expect(last).toBeDefined();
    if (!last) {
      return;
    }
    expect(animation.colors).toHaveLength(last.count);
    const again = SimulateBalls(Split(), Pack);
    const replay = again.frames[again.frames.length - 1];
    expect(Array.from(last.positions)).toEqual(
      Array.from(replay?.positions ?? []),
    );
  });

  it("grows the recording as emitters fire, then matches the cap", () => {
    const options: BallOptions = { ...Pack, spawnRate: 80, seed: "flood" };
    const animation = Run(Solid(1, 2, 3), options);
    const max = MaxBalls(options.size ?? 0, options.radius ?? 0);
    const frames = animation.frames;
    expect(frames[0]?.count).toBe(0);
    expect(frames[0]?.count).toBeLessThan(
      frames[frames.length - 1]?.count ?? 0,
    );
    for (let i = 1; i < frames.length; i++) {
      expect(frames[i]?.count ?? 0).toBeGreaterThanOrEqual(
        frames[i - 1]?.count ?? 0,
      );
      expect(frames[i]?.time ?? 0).toBeGreaterThan(frames[i - 1]?.time ?? 0);
    }
    expect(animation.colors).toHaveLength(max);
    const full = frames.find((frame) => frame.count === max);
    expect(full).toBeDefined();
    expect(full?.time ?? Number.POSITIVE_INFINITY).toBeLessThan(
      (max - 1) / (options.spawnRate ?? 1) + 0.15,
    );
  });

  it("settles after the box is full", () => {
    const animation = Run(Solid(0, 0, 0), Pack);
    const frames = animation.frames;
    const last = frames[frames.length - 1];
    const prior = frames[frames.length - 2];
    expect(last).toBeDefined();
    expect(prior).toBeDefined();
    if (!last || !prior) {
      return;
    }
    const max = MaxBalls(Pack.size ?? 0, Pack.radius ?? 0);
    expect(last.count).toBe(max);
    expect(prior.count).toBe(max);
  });

  it("repeats the recording for the same seed", () => {
    const image = Split();
    const a = Run(image, Pack);
    const b = Run(image, Pack);
    expect(a.colors).toEqual(b.colors);
    expect(a.frames).toHaveLength(b.frames.length);
    for (let i = 0; i < a.frames.length; i++) {
      expect(a.frames[i]?.time).toBe(b.frames[i]?.time);
      expect(Array.from(a.frames[i]?.positions ?? [])).toEqual(
        Array.from(b.frames[i]?.positions ?? []),
      );
    }
  });
});
