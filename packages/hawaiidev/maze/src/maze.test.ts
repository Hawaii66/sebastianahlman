import { describe, expect, it } from "vitest";
import {
  CreateMaze,
  EdgeCell,
  IsFloor,
  IsWall,
  NearestEdgeCell,
  Neighbors,
  OpenBorderHole,
  OppositeEdge,
  PickDistinctEdges,
} from "./index";

function FloorCount(maze: ReturnType<typeof CreateMaze>): number {
  let n = 0;
  for (const cell of maze.cells) {
    if (cell === 0) n += 1;
  }
  return n;
}

function ReachableFloors(maze: ReturnType<typeof CreateMaze>): number {
  let start: { x: number; y: number } | null = null;
  for (let y = 0; y < maze.height && !start; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (IsFloor(maze, { x, y })) {
        start = { x, y };
        break;
      }
    }
  }
  if (!start) return 0;
  const seen = new Set<string>();
  const stack = [start];
  seen.add(`${start.x},${start.y}`);
  while (stack.length > 0) {
    const cell = stack.pop();
    if (!cell) break;
    for (const next of Neighbors(maze, cell)) {
      const key = `${next.x},${next.y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      stack.push(next);
    }
  }
  return seen.size;
}

describe("CreateMaze", () => {
  it("repeats for the same seed", () => {
    const a = CreateMaze({ width: 8, height: 6, seed: "alpha", braid: 0 });
    const b = CreateMaze({ width: 8, height: 6, seed: "alpha", braid: 0 });
    expect(Array.from(a.cells)).toEqual(Array.from(b.cells));
  });

  it("differs for different seeds", () => {
    const a = CreateMaze({ width: 8, height: 6, seed: "alpha", braid: 0 });
    const b = CreateMaze({ width: 8, height: 6, seed: "beta", braid: 0 });
    expect(Array.from(a.cells)).not.toEqual(Array.from(b.cells));
  });

  it("uses a one-cell-thick outer border of walls", () => {
    const maze = CreateMaze({ width: 5, height: 4, seed: "border", braid: 0 });
    expect(maze.width).toBe(11);
    expect(maze.height).toBe(9);
    for (let x = 0; x < maze.width; x++) {
      expect(IsWall(maze, { x, y: 0 })).toBe(true);
      expect(IsWall(maze, { x, y: maze.height - 1 })).toBe(true);
    }
    for (let y = 0; y < maze.height; y++) {
      expect(IsWall(maze, { x: 0, y })).toBe(true);
      expect(IsWall(maze, { x: maze.width - 1, y })).toBe(true);
    }
  });

  it("connects every floor cell when braid is 0", () => {
    const maze = CreateMaze({
      width: 10,
      height: 8,
      seed: "perfect",
      braid: 0,
    });
    expect(ReachableFloors(maze)).toBe(FloorCount(maze));
  });

  it("keeps all floors reachable after braiding", () => {
    const maze = CreateMaze({
      width: 10,
      height: 8,
      seed: "braid",
      braid: 0.4,
    });
    expect(ReachableFloors(maze)).toBe(FloorCount(maze));
    expect(FloorCount(maze)).toBeGreaterThan(
      FloorCount(CreateMaze({ width: 10, height: 8, seed: "braid", braid: 0 })),
    );
  });
});

describe("EdgeCell", () => {
  it("stays on the inner floor of the requested edge", () => {
    const maze = CreateMaze({ width: 6, height: 5, seed: "edge", braid: 0 });
    const left = EdgeCell(maze, "left", () => 0.2);
    expect(left.x).toBe(1);
    expect(IsFloor(maze, left)).toBe(true);
    const right = EdgeCell(maze, "right", () => 0.5);
    expect(right.x).toBe(maze.width - 2);
    const top = EdgeCell(maze, "top", () => 0.1);
    expect(top.y).toBe(1);
    const bottom = EdgeCell(maze, "bottom", () => 0.9);
    expect(bottom.y).toBe(maze.height - 2);
  });
});

describe("PickDistinctEdges", () => {
  it("never picks the same edge twice", () => {
    let calls = 0;
    const random = () => {
      const values = [0.1, 0.1, 0.9, 0.5];
      const value = values[calls] ?? 0;
      calls += 1;
      return value;
    };
    const { start, goal } = PickDistinctEdges(random);
    expect(start).not.toBe(goal);
  });
});

describe("OppositeEdge", () => {
  it("maps each edge to its opposite", () => {
    expect(OppositeEdge("left")).toBe("right");
    expect(OppositeEdge("right")).toBe("left");
    expect(OppositeEdge("top")).toBe("bottom");
    expect(OppositeEdge("bottom")).toBe("top");
  });
});

describe("NearestEdgeCell", () => {
  it("keeps the shared axis from the preferred cell", () => {
    const maze = CreateMaze({ width: 8, height: 8, seed: "near", braid: 0 });
    const prefer = { x: maze.width - 2, y: 7 };
    const start = NearestEdgeCell(maze, "left", prefer);
    expect(start.x).toBe(1);
    expect(start.y).toBe(7);
    expect(IsFloor(maze, start)).toBe(true);
  });
});

describe("OpenBorderHole", () => {
  it("opens the outer border cell next to an edge floor", () => {
    const maze = CreateMaze({ width: 5, height: 5, seed: "hole", braid: 0 });
    const cell = { x: 1, y: 3 };
    expect(IsWall(maze, { x: 0, y: 3 })).toBe(true);
    OpenBorderHole(maze, "left", cell);
    expect(IsWall(maze, { x: 0, y: 3 })).toBe(false);
  });
});
