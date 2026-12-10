import { MinHeap } from "./heap";
import type { GridPoint, Search, SearchOptions, SearchStatus } from "./types";

type Internal<T> = {
  status: SearchStatus;
  start: T;
  goal: T;
  neighbors: (node: T) => T[];
  heuristic: (a: T, b: T) => number;
  cost: (from: T, to: T) => number;
  key: (node: T) => string;
  open: MinHeap<T>;
  openBestG: Map<string, number>;
  cameFrom: Map<string, T>;
  gScore: Map<string, number>;
  closed: Set<string>;
  closedNodes: T[];
  current: T | null;
  path: T[];
};

type SearchWithState<T> = Search<T> & {
  [InternalSlot]?: Internal<T>;
};

const InternalSlot = Symbol("astar.internal");

function DefaultKey(node: unknown): string {
  if (
    node !== null &&
    typeof node === "object" &&
    "x" in node &&
    "y" in node &&
    typeof (node as GridPoint).x === "number" &&
    typeof (node as GridPoint).y === "number"
  ) {
    return `${(node as GridPoint).x},${(node as GridPoint).y}`;
  }
  return String(node);
}

function Snapshot<T>(internal: Internal<T>): Search<T> {
  return {
    status: internal.status,
    start: internal.start,
    goal: internal.goal,
    open: internal.open.values(),
    closed: internal.closedNodes.slice(),
    path: internal.path.slice(),
    current: internal.current,
  };
}

function ReconstructPath<T>(internal: Internal<T>, end: T): T[] {
  const path: T[] = [end];
  let key = internal.key(end);
  while (internal.cameFrom.has(key)) {
    const prev = internal.cameFrom.get(key);
    if (!prev) break;
    path.push(prev);
    key = internal.key(prev);
  }
  path.reverse();
  return path;
}

export function CreateSearch<T>(options: SearchOptions<T>): Search<T> {
  const key = options.key ?? DefaultKey;
  const cost = options.cost ?? (() => 1);
  const startKey = key(options.start);
  const open = new MinHeap<T>();
  const h0 = options.heuristic(options.start, options.goal);
  open.push({ node: options.start, f: h0, g: 0 });

  const internal: Internal<T> = {
    status: "searching",
    start: options.start,
    goal: options.goal,
    neighbors: options.neighbors,
    heuristic: options.heuristic,
    cost,
    key,
    open,
    openBestG: new Map([[startKey, 0]]),
    cameFrom: new Map(),
    gScore: new Map([[startKey, 0]]),
    closed: new Set(),
    closedNodes: [],
    current: null,
    path: [],
  };

  const search = Snapshot(internal) as SearchWithState<T>;
  search[InternalSlot] = internal;
  return search;
}

function GetInternal<T>(search: Search<T>): Internal<T> {
  const internal = (search as SearchWithState<T>)[InternalSlot];
  if (!internal) {
    throw new Error("StepSearch: unknown search instance");
  }
  return internal;
}

function SyncSearch<T>(search: Search<T>, internal: Internal<T>): Search<T> {
  search.status = internal.status;
  search.open = internal.open.values();
  search.closed = internal.closedNodes.slice();
  search.path = internal.path.slice();
  search.current = internal.current;
  (search as SearchWithState<T>)[InternalSlot] = internal;
  return search;
}

/** Expand one open node. Mutates and returns the same search object. */
export function StepSearch<T>(search: Search<T>): Search<T> {
  const internal = GetInternal(search);
  if (internal.status !== "searching") {
    return SyncSearch(search, internal);
  }

  for (;;) {
    const entry = internal.open.pop();
    if (!entry) {
      internal.status = "failed";
      internal.current = null;
      internal.path = [];
      return SyncSearch(search, internal);
    }

    const key = internal.key(entry.node);
    const bestG = internal.openBestG.get(key);
    if (bestG !== undefined && entry.g > bestG) {
      continue;
    }
    if (internal.closed.has(key)) {
      continue;
    }

    internal.current = entry.node;
    internal.closed.add(key);
    internal.closedNodes.push(entry.node);

    if (key === internal.key(internal.goal)) {
      internal.status = "found";
      internal.path = ReconstructPath(internal, entry.node);
      return SyncSearch(search, internal);
    }

    const gHere = internal.gScore.get(key) ?? entry.g;
    for (const next of internal.neighbors(entry.node)) {
      const nextKey = internal.key(next);
      if (internal.closed.has(nextKey)) continue;
      const stepCost = internal.cost(entry.node, next);
      const tentative = gHere + stepCost;
      const known = internal.gScore.get(nextKey);
      if (known !== undefined && tentative >= known) continue;

      internal.cameFrom.set(nextKey, entry.node);
      internal.gScore.set(nextKey, tentative);
      internal.openBestG.set(nextKey, tentative);
      const f = tentative + internal.heuristic(next, internal.goal);
      internal.open.push({ node: next, f, g: tentative });
    }

    return SyncSearch(search, internal);
  }
}

/** Run until found or failed. */
export function RunSearch<T>(search: Search<T>): Search<T> {
  while (search.status === "searching") {
    StepSearch(search);
  }
  return search;
}

export function Manhattan(a: GridPoint, b: GridPoint): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function GridKey(point: GridPoint): string {
  return `${point.x},${point.y}`;
}
