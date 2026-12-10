export type SearchStatus = "searching" | "found" | "failed";

export type SearchOptions<T> = {
  start: T;
  goal: T;
  neighbors: (node: T) => T[];
  heuristic: (a: T, b: T) => number;
  cost?: (from: T, to: T) => number;
  key?: (node: T) => string;
};

export type Search<T> = {
  status: SearchStatus;
  start: T;
  goal: T;
  /** Nodes waiting to be expanded (open set), best-first order not guaranteed. */
  open: T[];
  /** Nodes already expanded. */
  closed: T[];
  /** Full solution path when status is `found`; otherwise empty. */
  path: T[];
  /** Last node expanded by {@link StepSearch}, if any. */
  current: T | null;
};

export type GridPoint = {
  x: number;
  y: number;
};
