import {
  CreateSearch,
  Manhattan,
  type Search,
  StepSearch,
} from "@sebastianahlman/astar";
import {
  type Cell,
  CreateMaze,
  CreateRandom,
  type Edge,
  EdgeCell,
  IsWall,
  type Maze,
  NearestEdgeCell,
  Neighbors,
  OpenBorderHole,
  OppositeEdge,
  PickDistinctEdges,
} from "@sebastianahlman/maze";
import { useEffect, useRef } from "react";

const Bg = "#0c0c0c";
const WallFill = "#1a1a1a";
const ClosedFill = "rgba(255, 177, 74, 0.14)";
const OpenFill = "rgba(255, 177, 74, 0.3)";
const PathStroke = "#ffb14a";
const MarkerFill = "#ffb14a";
const CurrentFill = "rgba(255, 177, 74, 0.55)";

const HoldMs = 1400;
const PathDrawMs = 700;
const HandoffMs = 900;
const StepMs = 15;
/** Chamber count on the short axis (full grid is 2n+1 with 1-cell walls). */
const TargetShortChambers = 16;
const Braid = 0.1;
const ReservePadCss = 10;

type Phase = "search" | "hold" | "handoff";

type Reserve = {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
};

type Scene = {
  maze: Maze;
  start: Cell;
  goal: Cell;
  startHole: Cell;
  goalHole: Cell;
  startEdge: Edge;
  goalEdge: Edge;
  search: Search<Cell>;
  reserve: Reserve;
};

type Offset = { x: number; y: number };

type MazeFooterProps = {
  brandAt: string;
  brand: string;
  email: string;
  github: string;
  personal: string;
};

function PrefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function GridSize(
  width: number,
  height: number,
): { cols: number; rows: number } {
  const short = Math.max(1, Math.min(width, height));
  const long = Math.max(short, Math.max(width, height));
  const shortChambers = Math.max(8, Math.min(26, TargetShortChambers));
  const longChambers = Math.max(
    shortChambers,
    Math.round(shortChambers * (long / short)),
  );
  if (width >= height) {
    return { cols: longChambers, rows: shortChambers };
  }
  return { cols: shortChambers, rows: longChambers };
}

const Edges: Edge[] = ["left", "right", "top", "bottom"];

function PickGoalEdge(startEdge: Edge, random: () => number): Edge {
  const others = Edges.filter((edge) => edge !== startEdge);
  const goal =
    others[Math.min(others.length - 1, Math.floor(random() * others.length))];
  if (!goal) {
    throw new Error("PickGoalEdge: no goal");
  }
  return goal;
}

function InReserve(cell: Cell, reserve: Reserve): boolean {
  return (
    cell.x >= reserve.x0 &&
    cell.x <= reserve.x1 &&
    cell.y >= reserve.y0 &&
    cell.y <= reserve.y1
  );
}

function DefaultReserve(mazeW: number, mazeH: number): Reserve {
  const rw = Math.max(3, Math.floor(mazeW * 0.42));
  const rh = Math.max(3, Math.floor(mazeH * 0.36));
  const x0 = Math.floor((mazeW - rw) / 2);
  const y0 = Math.floor((mazeH - rh) / 2);
  return {
    x0,
    y0,
    x1: Math.min(mazeW - 1, x0 + rw - 1),
    y1: Math.min(mazeH - 1, y0 + rh - 1),
  };
}

function ReserveFromPanel(
  mazeW: number,
  mazeH: number,
  mountW: number,
  mountH: number,
  panel: DOMRect,
  mount: DOMRect,
): Reserve {
  const cellSize = Math.min(mountW / mazeW, mountH / mazeH);
  const gridW = cellSize * mazeW;
  const gridH = cellSize * mazeH;
  const originX = (mountW - gridW) / 2;
  const originY = (mountH - gridH) / 2;

  const left = panel.left - mount.left - ReservePadCss;
  const top = panel.top - mount.top - ReservePadCss;
  const right = panel.right - mount.left + ReservePadCss;
  const bottom = panel.bottom - mount.top + ReservePadCss;

  const x0 = Math.max(0, Math.floor((left - originX) / cellSize));
  const y0 = Math.max(0, Math.floor((top - originY) / cellSize));
  const x1 = Math.min(mazeW - 1, Math.ceil((right - originX) / cellSize) - 1);
  const y1 = Math.min(mazeH - 1, Math.ceil((bottom - originY) / cellSize) - 1);

  if (x1 - x0 < 2 || y1 - y0 < 2) {
    return DefaultReserve(mazeW, mazeH);
  }
  return { x0, y0, x1, y1 };
}

function ApplyReserve(maze: Maze, reserve: Reserve): void {
  for (let y = reserve.y0; y <= reserve.y1; y++) {
    for (let x = reserve.x0; x <= reserve.x1; x++) {
      maze.cells[y * maze.width + x] = 1;
    }
  }
}

function MakeScene(
  cols: number,
  rows: number,
  seed: string,
  reserve: Reserve | null,
  continuity?: { startEdge: Edge; prefer: Cell },
): Scene {
  const maze = CreateMaze({
    width: cols,
    height: rows,
    seed,
    braid: Braid,
  });
  const resolved = reserve ?? DefaultReserve(maze.width, maze.height);
  ApplyReserve(maze, resolved);

  const random = CreateRandom(`${seed}:edges`);
  const startEdge = continuity?.startEdge ?? PickDistinctEdges(random).start;
  const goalEdge = PickGoalEdge(startEdge, random);
  const start = continuity
    ? NearestEdgeCell(maze, startEdge, continuity.prefer)
    : EdgeCell(maze, startEdge, CreateRandom(`${seed}:start`));
  const goalRandom = CreateRandom(`${seed}:goal`);
  let goal = EdgeCell(maze, goalEdge, goalRandom);
  for (let attempt = 0; attempt < 8; attempt++) {
    if (start.x !== goal.x || start.y !== goal.y) break;
    goal = EdgeCell(maze, goalEdge, goalRandom);
  }
  const startHole = OpenBorderHole(maze, startEdge, start);
  const goalHole = OpenBorderHole(maze, goalEdge, goal);
  const search = CreateSearch({
    start,
    goal,
    neighbors: (cell) => Neighbors(maze, cell),
    heuristic: Manhattan,
  });
  return {
    maze,
    start,
    goal,
    startHole,
    goalHole,
    startEdge,
    goalEdge,
    search,
    reserve: resolved,
  };
}

function HandoffDelta(
  edge: Edge,
  width: number,
  height: number,
): { out: Offset; inn: Offset } {
  if (edge === "top") {
    return { out: { x: 0, y: height }, inn: { x: 0, y: -height } };
  }
  if (edge === "bottom") {
    return { out: { x: 0, y: -height }, inn: { x: 0, y: height } };
  }
  if (edge === "right") {
    return { out: { x: -width, y: 0 }, inn: { x: width, y: 0 } };
  }
  return { out: { x: width, y: 0 }, inn: { x: -width, y: 0 } };
}

function EaseInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

function CellCenter(
  cell: Cell,
  originX: number,
  originY: number,
  cellSize: number,
): { x: number; y: number } {
  return {
    x: originX + (cell.x + 0.5) * cellSize,
    y: originY + (cell.y + 0.5) * cellSize,
  };
}

function ExtendedPath(scene: Scene): Cell[] {
  const path = scene.search.path;
  if (path.length === 0) return [];
  return [scene.startHole, ...path, scene.goalHole];
}

/** Partial polyline points for amount in [0, 1]. */
function TracePath(
  cells: Cell[],
  originX: number,
  originY: number,
  cellSize: number,
  amount: number,
): { x: number; y: number }[] {
  if (cells.length === 0 || amount <= 0) return [];
  const pts = cells.map((cell) => CellCenter(cell, originX, originY, cellSize));
  if (amount >= 1) return pts;

  let total = 0;
  const segLens: number[] = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (!a || !b) {
      segLens.push(0);
      continue;
    }
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    segLens.push(len);
    total += len;
  }
  const target = total * amount;
  const out: { x: number; y: number }[] = [];
  const first = pts[0];
  if (!first) return out;
  out.push(first);
  let walked = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const len = segLens[i - 1] ?? 0;
    if (!a || !b) continue;
    if (walked + len <= target) {
      out.push(b);
      walked += len;
      continue;
    }
    const t = len <= 0 ? 1 : (target - walked) / len;
    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    break;
  }
  return out;
}

function DrawScene(
  ctx: CanvasRenderingContext2D,
  scene: Scene,
  width: number,
  height: number,
  offset: Offset,
  opacity: number,
  pathDraw: number,
) {
  const { maze, reserve } = scene;
  const cellSize = Math.min(width / maze.width, height / maze.height);
  const gridW = cellSize * maze.width;
  const gridH = cellSize * maze.height;
  const originX = (width - gridW) / 2 + offset.x;
  const originY = (height - gridH) / 2 + offset.y;

  ctx.save();
  ctx.globalAlpha = opacity;

  ctx.fillStyle = WallFill;
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (InReserve({ x, y }, reserve)) continue;
      if (!IsWall(maze, { x, y })) continue;
      ctx.fillRect(
        originX + x * cellSize,
        originY + y * cellSize,
        cellSize + 0.5,
        cellSize + 0.5,
      );
    }
  }

  for (const cell of scene.search.closed) {
    if (InReserve(cell, reserve) || IsWall(maze, cell)) continue;
    ctx.fillStyle = ClosedFill;
    ctx.fillRect(
      originX + cell.x * cellSize,
      originY + cell.y * cellSize,
      cellSize,
      cellSize,
    );
  }

  for (const cell of scene.search.open) {
    if (InReserve(cell, reserve) || IsWall(maze, cell)) continue;
    ctx.fillStyle = OpenFill;
    ctx.fillRect(
      originX + cell.x * cellSize,
      originY + cell.y * cellSize,
      cellSize,
      cellSize,
    );
  }

  if (scene.search.current && scene.search.status === "searching") {
    const cell = scene.search.current;
    if (!InReserve(cell, reserve) && !IsWall(maze, cell)) {
      ctx.fillStyle = CurrentFill;
      ctx.fillRect(
        originX + cell.x * cellSize,
        originY + cell.y * cellSize,
        cellSize,
        cellSize,
      );
    }
  }

  if (scene.search.status === "found" && pathDraw > 0) {
    const pts = TracePath(
      ExtendedPath(scene),
      originX,
      originY,
      cellSize,
      pathDraw,
    );
    if (pts.length > 1) {
      ctx.strokeStyle = PathStroke;
      ctx.lineWidth = Math.max(2, cellSize * 0.35);
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (!p) continue;
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
  }

  const markerR = Math.max(2.5, cellSize * 0.28);
  for (const cell of [scene.startHole, scene.goalHole]) {
    if (InReserve(cell, reserve)) continue;
    const c = CellCenter(cell, originX, originY, cellSize);
    ctx.fillStyle = MarkerFill;
    ctx.beginPath();
    ctx.arc(c.x, c.y, markerR, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export default function MazeFooter({
  brandAt,
  brand,
  email,
  github,
  personal,
}: MazeFooterProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    const canvas = canvasRef.current;
    const panel = panelRef.current;
    if (!mount || !canvas || !panel) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 1;
    let height = 1;
    let cssW = 1;
    let cssH = 1;
    let cols = 8;
    let rows = 8;
    let seed = 0;
    let phase: Phase = "search";
    let reserve: Reserve | null = null;
    let current = MakeScene(cols, rows, `maze-${seed}`, reserve);
    let incoming: Scene | null = null;
    let holdUntil = 0;
    let holdStarted = 0;
    let handoffStart = 0;
    let handoffGoal: Edge = current.goalEdge;
    let nextStepAt = 0;
    let raf = 0;
    let running = true;
    const reduced = PrefersReducedMotion();

    const measureReserve = (mazeW: number, mazeH: number): Reserve => {
      const mountBox = mount.getBoundingClientRect();
      const panelBox = panel.getBoundingClientRect();
      if (panelBox.width < 8 || panelBox.height < 8) {
        return DefaultReserve(mazeW, mazeH);
      }
      return ReserveFromPanel(
        mazeW,
        mazeH,
        cssW,
        cssH,
        panelBox,
        mountBox,
      );
    };

    const rebuild = (
      nextSeed = seed,
      continuity?: { startEdge: Edge; prefer: Cell },
    ) => {
      const grid = GridSize(cssW, cssH);
      cols = grid.cols;
      rows = grid.rows;
      reserve = measureReserve(cols * 2 + 1, rows * 2 + 1);

      for (let tries = 0; tries < 12; tries++) {
        const sceneSeed = `maze-${nextSeed}-r${tries}`;
        const probe = MakeScene(cols, rows, sceneSeed, reserve, continuity);
        while (probe.search.status === "searching") {
          StepSearch(probe.search);
        }
        if (probe.search.status === "found") {
          return MakeScene(cols, rows, sceneSeed, reserve, continuity);
        }
      }
      return MakeScene(cols, rows, `maze-${nextSeed}`, reserve, continuity);
    };

    let lastCssW = -1;
    let lastCssH = -1;
    let resizeRaf = 0;
    let laidOut = false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = Math.max(1, mount.clientWidth);
      cssH = Math.max(1, mount.clientHeight);
      const nextW = Math.max(1, Math.floor(cssW * dpr));
      const nextH = Math.max(1, Math.floor(cssH * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      width = nextW;
      height = nextH;
      if (laidOut && cssW === lastCssW && cssH === lastCssH) return;
      lastCssW = cssW;
      lastCssH = cssH;
      laidOut = true;
      current = rebuild(seed);
      if (reduced) {
        while (current.search.status === "searching") {
          StepSearch(current.search);
        }
      } else {
        phase = "search";
        incoming = null;
        nextStepAt = 0;
      }
    };

    const scheduleResize = () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(resize);
    };

    const observer = new ResizeObserver(scheduleResize);
    observer.observe(mount);
    resize();

    const pathDrawFor = (now: number): number => {
      if (current.search.status !== "found") return 0;
      if (reduced) return 1;
      const t = Math.min(1, (now - holdStarted) / PathDrawMs);
      return EaseInOut(t);
    };

    const frame = (now: number) => {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;

      ctx.fillStyle = Bg;
      ctx.fillRect(0, 0, width, height);

      if (reduced) {
        DrawScene(ctx, current, width, height, { x: 0, y: 0 }, 1, 1);
        return;
      }

      if (phase === "search") {
        if (now >= nextStepAt) {
          if (current.search.status === "searching") {
            StepSearch(current.search);
          }
          nextStepAt = now + StepMs;
        }
        DrawScene(ctx, current, width, height, { x: 0, y: 0 }, 1, 0);
        if (current.search.status === "found") {
          phase = "hold";
          holdStarted = now;
          holdUntil = now + HoldMs;
        } else if (current.search.status === "failed") {
          seed += 1;
          current = rebuild(seed);
          nextStepAt = now + StepMs;
        }
        return;
      }

      if (phase === "hold") {
        DrawScene(
          ctx,
          current,
          width,
          height,
          { x: 0, y: 0 },
          1,
          pathDrawFor(now),
        );
        if (now >= holdUntil) {
          handoffGoal = current.goalEdge;
          seed += 1;
          incoming = rebuild(seed, {
            startEdge: OppositeEdge(current.goalEdge),
            prefer: current.goalHole,
          });
          phase = "handoff";
          handoffStart = now;
        }
        return;
      }

      const next = incoming;
      if (!next) {
        phase = "search";
        nextStepAt = now + StepMs;
        return;
      }
      const t = Math.min(1, (now - handoffStart) / HandoffMs);
      const e = EaseInOut(t);
      const delta = HandoffDelta(handoffGoal, width, height);
      DrawScene(
        ctx,
        current,
        width,
        height,
        { x: delta.out.x * e, y: delta.out.y * e },
        1 - e,
        1,
      );
      DrawScene(
        ctx,
        next,
        width,
        height,
        { x: delta.inn.x * (1 - e), y: delta.inn.y * (1 - e) },
        e,
        0,
      );

      if (t >= 1) {
        current = next;
        incoming = null;
        phase = "search";
        nextStepAt = now + StepMs;
      }
    };

    raf = requestAnimationFrame(frame);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(resizeRaf);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="maze-footer" ref={mountRef}>
      <canvas className="maze-footer-canvas" ref={canvasRef} aria-hidden="true" />
      <div className="site-footer-panel" ref={panelRef}>
        <div className="site-footer-inner">
          <span className="site-footer-name">
            <span className="site-footer-at">{brandAt}</span>
            {brand}
          </span>
          <nav className="site-footer-links" aria-label="Footer">
            <a href={`mailto:${email}`}>{email}</a>
            <a href={github}>GitHub</a>
            <a href={personal}>sebastianahlman.se</a>
          </nav>
        </div>
      </div>
    </div>
  );
}
