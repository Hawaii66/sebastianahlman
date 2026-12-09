import { CreateCell } from "./cell";
import { CreateNoise } from "./noise";
import type { Terrain, Position, TerrainOptions, SampleNoise, HeightBand, Cell } from "./types";

export function IsInside(terrain: Terrain, position: Position): boolean {
    return position.x >= 0 && position.x < terrain.size.width && position.y >= 0 && position.y < terrain.size.height
}

export function IndexToPosition(terrain: Terrain, index: number): Position {
    const x = index % terrain.size.width;
    const y = Math.floor(index / terrain.size.width);
    return { x, y };
}

export function PositionToIndex(terrain: Terrain, position: Position): number {
    return position.y * terrain.size.width + position.x;
}

export function GenerateTerrain(options: TerrainOptions): Terrain {
    const noise = CreateNoise(options);
    const heightMap = GenerateHeightMap(noise, options);
    const cells = CreateCells(heightMap, options);

    const terrain: Terrain = {
        size: options.size,
        cells: cells
    }

    return terrain
}

function CreateCells(heightMap: number[][], options: TerrainOptions): Cell[] {
    const cells: Cell[] = [];
    for (let y = 0; y < options.size.height; y++) {
        for (let x = 0; x < options.size.width; x++) {
            const height = heightMap[y][x];
            const band = GetHeightBand(height, options.height.bands);
            const color = band.colors[Math.floor(Math.random() * band.colors.length)];
            const position: Position = { x, y };
            const cell: Cell = CreateCell(position, color, band);
            cells.push(cell);
        }
    }
    return cells
}

function GenerateHeightMap(noise: SampleNoise, options: TerrainOptions): number[][] {
    const heightMap: number[][] = [];
    for (let y = 0; y < options.size.height; y++) {
        const row: number[] = [];
        for (let x = 0; x < options.size.width; x++) {
            const position: Position = { x, y };
            const height = noise(position);
            row.push(height);
        }
        heightMap.push(row);
    }
    return heightMap;
}

function GetHeightBand(height: number, bands: HeightBand[]): HeightBand {
    for (const band of bands) {
        if (height <= band.noiseHeight) {
            return band;
        }
    }
    return bands[bands.length - 1];
}