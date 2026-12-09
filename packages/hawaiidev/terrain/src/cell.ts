import { IsInside, PositionToIndex } from "./terrain";
import type { Cell, Position, Terrain } from "./types";

export function GetCell(
  terrain: Terrain,
  position: Position,
): Cell | undefined {
  if (!IsInside(terrain, position)) {
    return undefined;
  }
  const index = PositionToIndex(terrain, position);
  return terrain.cells[index];
}

export function CreateCell(
  position: Position,
  color: string,
  height: number,
): Cell {
  return {
    position,
    height,
    color,
  };
}
