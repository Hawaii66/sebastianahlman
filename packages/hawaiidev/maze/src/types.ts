export type Cell = {
  x: number;
  y: number;
};

export type Edge = "left" | "right" | "top" | "bottom";

export type MazeOptions = {
  /**
   * Number of chamber cells horizontally (passage rooms).
   * Full grid width is `2 * width + 1` (walls are one cell thick, including the border).
   */
  width: number;
  /** Number of chamber cells vertically. Full grid height is `2 * height + 1`. */
  height: number;
  /** Repeats the same maze. Omit for a new random layout. */
  seed?: string;
  /**
   * Extra openings through internal walls (0–1). Higher = more loops / more open.
   * Default 0.28.
   */
  braid?: number;
};

export type Maze = {
  /** Full grid width including one-cell border walls. */
  width: number;
  /** Full grid height including one-cell border walls. */
  height: number;
  /**
   * Row-major cells (`y * width + x`).
   * `1` = wall, `0` = floor. Outer border is always wall.
   */
  cells: Uint8Array;
};
