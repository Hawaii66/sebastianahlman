import { describe, expect, it } from "vitest";
import { CreateSearch, Manhattan, RunSearch, StepSearch } from "./index";
import type { GridPoint } from "./types";

function GridNeighbors(width: number, height: number, blocked: Set<string>) {
  return (node: GridPoint): GridPoint[] => {
    const next: GridPoint[] = [];
    for (const [dx, dy] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ] as const) {
      const x = node.x + dx;
      const y = node.y + dy;
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      if (blocked.has(`${x},${y}`)) continue;
      next.push({ x, y });
    }
    return next;
  };
}

describe("A*", () => {
  it("finds a straight path on an open grid", () => {
    const search = CreateSearch({
      start: { x: 0, y: 0 },
      goal: { x: 3, y: 0 },
      neighbors: GridNeighbors(4, 1, new Set()),
      heuristic: Manhattan,
    });
    RunSearch(search);
    expect(search.status).toBe("found");
    expect(search.path.map((p) => `${p.x},${p.y}`)).toEqual([
      "0,0",
      "1,0",
      "2,0",
      "3,0",
    ]);
  });

  it("routes around a wall", () => {
    const blocked = new Set(["1,0"]);
    const search = CreateSearch({
      start: { x: 0, y: 0 },
      goal: { x: 2, y: 0 },
      neighbors: GridNeighbors(3, 2, blocked),
      heuristic: Manhattan,
    });
    RunSearch(search);
    expect(search.status).toBe("found");
    expect(search.path[0]).toEqual({ x: 0, y: 0 });
    expect(search.path[search.path.length - 1]).toEqual({ x: 2, y: 0 });
    expect(search.path.some((p) => p.x === 1 && p.y === 0)).toBe(false);
  });

  it("fails when the goal is unreachable", () => {
    const blocked = new Set(["1,0", "1,1"]);
    const search = CreateSearch({
      start: { x: 0, y: 0 },
      goal: { x: 2, y: 0 },
      neighbors: GridNeighbors(3, 2, blocked),
      heuristic: Manhattan,
    });
    RunSearch(search);
    expect(search.status).toBe("failed");
    expect(search.path).toEqual([]);
  });

  it("exposes open and closed sets while stepping", () => {
    const search = CreateSearch({
      start: { x: 0, y: 0 },
      goal: { x: 2, y: 2 },
      neighbors: GridNeighbors(3, 3, new Set()),
      heuristic: Manhattan,
    });
    StepSearch(search);
    expect(search.status).toBe("searching");
    expect(search.closed.length).toBe(1);
    expect(search.open.length).toBeGreaterThan(0);
    expect(search.path).toEqual([]);
    RunSearch(search);
    expect(search.status).toBe("found");
  });
});
