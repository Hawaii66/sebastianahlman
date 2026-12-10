import { CreateRandom, PickIndex } from "./rng";
import type { Cell, Edge, Maze, MazeOptions } from "./types";

const Dirs: { dx: number; dy: number }[] = [
  { dx: 0, dy: -1 },
  { dx: 1, dy: 0 },
  { dx: 0, dy: 1 },
  { dx: -1, dy: 0 },
];

function Index(maze: Maze, cell: Cell): number {
  return cell.y * maze.width + cell.x;
}

function InBounds(maze: Maze, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < maze.width && y < maze.height;
}

function ShuffleInPlace<T>(items: T[], random: () => number): void {
  for (let i = items.length - 1; i > 0; i--) {
    const j = PickIndex(random, i + 1);
    const a = items[i];
    const b = items[j];
    if (a === undefined || b === undefined) continue;
    items[i] = b;
    items[j] = a;
  }
}

export function IsWall(maze: Maze, cell: Cell): boolean {
  if (!InBounds(maze, cell.x, cell.y)) return true;
  return (maze.cells[Index(maze, cell)] ?? 1) !== 0;
}

export function IsFloor(maze: Maze, cell: Cell): boolean {
  return !IsWall(maze, cell);
}

/**
 * Perfect maze on a cell grid: walls and floors are both one cell thick,
 * including a solid one-cell outer border. `width`/`height` are chamber counts.
 */
export function CreateMaze(options: MazeOptions): Maze {
  const chambersX = Math.max(1, Math.floor(options.width));
  const chambersY = Math.max(1, Math.floor(options.height));
  const width = chambersX * 2 + 1;
  const height = chambersY * 2 + 1;
  const cells = new Uint8Array(width * height);
  cells.fill(1);

  const maze: Maze = { width, height, cells };
  const random = CreateRandom(options.seed);

  const floorAt = (cx: number, cy: number): Cell => ({
    x: cx * 2 + 1,
    y: cy * 2 + 1,
  });

  const setFloor = (cell: Cell) => {
    cells[Index(maze, cell)] = 0;
  };

  const visited = new Uint8Array(chambersX * chambersY);
  const chamberIndex = (cx: number, cy: number) => cy * chambersX + cx;
  const startCx = PickIndex(random, chambersX);
  const startCy = PickIndex(random, chambersY);
  const stack: { cx: number; cy: number }[] = [{ cx: startCx, cy: startCy }];
  visited[chamberIndex(startCx, startCy)] = 1;
  setFloor(floorAt(startCx, startCy));

  const order = [0, 1, 2, 3];

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    if (!current) break;

    ShuffleInPlace(order, random);
    let carved = false;

    for (const dirIndex of order) {
      const dir = Dirs[dirIndex];
      if (!dir) continue;
      const ncx = current.cx + dir.dx;
      const ncy = current.cy + dir.dy;
      if (ncx < 0 || ncy < 0 || ncx >= chambersX || ncy >= chambersY) continue;
      const nextIndex = chamberIndex(ncx, ncy);
      if (visited[nextIndex]) continue;

      const from = floorAt(current.cx, current.cy);
      const to = floorAt(ncx, ncy);
      const mid: Cell = {
        x: (from.x + to.x) >> 1,
        y: (from.y + to.y) >> 1,
      };
      setFloor(mid);
      setFloor(to);
      visited[nextIndex] = 1;
      stack.push({ cx: ncx, cy: ncy });
      carved = true;
      break;
    }

    if (!carved) {
      stack.pop();
    }
  }

  const braid = Math.min(1, Math.max(0, options.braid ?? 0.28));
  if (braid > 0) {
    Braid(maze, braid, random);
  }

  return maze;
}

/** Knock openings through internal walls that sit between two floors. */
function Braid(maze: Maze, rate: number, random: () => number): void {
  const candidates: Cell[] = [];
  for (let y = 1; y < maze.height - 1; y++) {
    for (let x = 1; x < maze.width - 1; x++) {
      if ((maze.cells[y * maze.width + x] ?? 1) === 0) continue;
      const left = (maze.cells[y * maze.width + (x - 1)] ?? 1) === 0;
      const right = (maze.cells[y * maze.width + (x + 1)] ?? 1) === 0;
      const up = (maze.cells[(y - 1) * maze.width + x] ?? 1) === 0;
      const down = (maze.cells[(y + 1) * maze.width + x] ?? 1) === 0;
      if ((left && right && !up && !down) || (up && down && !left && !right)) {
        candidates.push({ x, y });
      }
    }
  }
  for (const cell of candidates) {
    if (random() < rate) {
      maze.cells[Index(maze, cell)] = 0;
    }
  }
}

/** 4-connected floor neighbors. */
export function Neighbors(maze: Maze, cell: Cell): Cell[] {
  if (!IsFloor(maze, cell)) return [];
  const result: Cell[] = [];
  for (const dir of Dirs) {
    const next = { x: cell.x + dir.dx, y: cell.y + dir.dy };
    if (IsFloor(maze, next)) result.push(next);
  }
  return result;
}

/** Floor cells along the inner side of the given border. */
export function EdgeCells(maze: Maze, edge: Edge): Cell[] {
  const cells: Cell[] = [];
  if (edge === "left") {
    const x = 1;
    for (let y = 1; y < maze.height - 1; y++) {
      if (IsFloor(maze, { x, y })) cells.push({ x, y });
    }
  } else if (edge === "right") {
    const x = maze.width - 2;
    for (let y = 1; y < maze.height - 1; y++) {
      if (IsFloor(maze, { x, y })) cells.push({ x, y });
    }
  } else if (edge === "top") {
    const y = 1;
    for (let x = 1; x < maze.width - 1; x++) {
      if (IsFloor(maze, { x, y })) cells.push({ x, y });
    }
  } else {
    const y = maze.height - 2;
    for (let x = 1; x < maze.width - 1; x++) {
      if (IsFloor(maze, { x, y })) cells.push({ x, y });
    }
  }
  return cells;
}

/** Random floor cell on the given edge. */
export function EdgeCell(
  maze: Maze,
  edge: Edge,
  random: () => number = Math.random,
): Cell {
  const cells = EdgeCells(maze, edge);
  if (cells.length === 0) {
    throw new Error("EdgeCell: no floor cells on edge");
  }
  const picked = cells[PickIndex(random, cells.length)];
  if (!picked) {
    throw new Error("EdgeCell: maze has no cells");
  }
  return picked;
}

/** Outer border cell adjacent to an edge floor cell (the entrance/exit hole). */
export function BorderHole(edge: Edge, cell: Cell): Cell {
  if (edge === "left") return { x: 0, y: cell.y };
  if (edge === "right") return { x: cell.x + 1, y: cell.y };
  if (edge === "top") return { x: cell.x, y: 0 };
  return { x: cell.x, y: cell.y + 1 };
}

/** Open a one-cell hole in the outer border at the edge cell. */
export function OpenBorderHole(maze: Maze, edge: Edge, cell: Cell): Cell {
  const hole = BorderHole(edge, cell);
  if (
    hole.x >= 0 &&
    hole.y >= 0 &&
    hole.x < maze.width &&
    hole.y < maze.height
  ) {
    maze.cells[Index(maze, hole)] = 0;
  }
  return hole;
}

/**
 * Floor cell on `edge` closest to `prefer` (same x for top/bottom, same y for
 * left/right when possible — used to keep maze handoffs continuous).
 */
export function NearestEdgeCell(maze: Maze, edge: Edge, prefer: Cell): Cell {
  const cells = EdgeCells(maze, edge);
  if (cells.length === 0) {
    throw new Error("NearestEdgeCell: no floor cells on edge");
  }
  let best = cells[0];
  if (!best) {
    throw new Error("NearestEdgeCell: no floor cells on edge");
  }
  let bestDist = Number.POSITIVE_INFINITY;
  for (const cell of cells) {
    const dist =
      edge === "left" || edge === "right"
        ? Math.abs(cell.y - prefer.y)
        : Math.abs(cell.x - prefer.x);
    if (dist < bestDist) {
      bestDist = dist;
      best = cell;
      if (dist === 0) break;
    }
  }
  return best;
}

const AllEdges: Edge[] = ["left", "right", "top", "bottom"];

export function OppositeEdge(edge: Edge): Edge {
  if (edge === "left") return "right";
  if (edge === "right") return "left";
  if (edge === "top") return "bottom";
  return "top";
}

/** Two distinct edges, chosen at random. */
export function PickDistinctEdges(random: () => number = Math.random): {
  start: Edge;
  goal: Edge;
} {
  const start = AllEdges[PickIndex(random, AllEdges.length)];
  if (!start) {
    throw new Error("PickDistinctEdges: no edges");
  }
  const others = AllEdges.filter((edge) => edge !== start);
  const goal = others[PickIndex(random, others.length)];
  if (!goal) {
    throw new Error("PickDistinctEdges: no goal edge");
  }
  return { start, goal };
}

export function CellKey(cell: Cell): string {
  return `${cell.x},${cell.y}`;
}

export function SameCell(a: Cell, b: Cell): boolean {
  return a.x === b.x && a.y === b.y;
}

/** @deprecated Use {@link IsWall}. */
export function HasWall(maze: Maze, cell: Cell): boolean {
  return IsWall(maze, cell);
}
