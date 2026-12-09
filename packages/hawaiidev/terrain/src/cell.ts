import { IsInside, PositionToIndex } from "./terrain";
import type { Terrain, Position, Cell, HeightBand } from "./types";

export function GetCell(terrain: Terrain, position: Position): Cell | undefined {
    if (!IsInside(terrain, position)) {
        return undefined;
    }
    const index = PositionToIndex(terrain, position);
    return terrain.cells[index];
}

export function CreateCell(position:Position, color:string, heightBand:HeightBand):Cell{
    const height = heightBand.baseHeight + (Math.random() * heightBand.heightVariation);

    return {
        position,
        height,
        color,
        heightBand
    }
}