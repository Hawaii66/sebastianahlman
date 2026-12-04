import { IsInside, PositionToIndex } from "./terrain";
import type { Terrain, Position, Cell } from "./types";

export function GetCell(terrain: Terrain, position: Position): Cell | undefined {
    if (!IsInside(terrain, position)) {
        return undefined;
    }
    const index = PositionToIndex(terrain, position);
    return terrain.cells[index];
}

export function CreateCell(position:Position, height:number, color:string):Cell{
    return {
        position,
        height,
        color
    }
}