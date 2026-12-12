import {
  ColorToRgb,
  GetCell,
  type Terrain,
} from "@sebastianahlman/terrain";

export type LandMeshData = {
  positions: Float32Array;
  colors: Float32Array;
  width: number;
  height: number;
};

export type WaterMeshData = {
  positions: Float32Array;
  colors: Float32Array;
  normals: Float32Array;
  bindingVertex: Uint32Array;
  bindingCell: Uint32Array;
  bindingAbove: Uint8Array;
  width: number;
  height: number;
};

type WaterCorner = {
  x: number;
  y: number;
  z: number;
  cell: number | null;
  above?: boolean;
};

export function cellTables(terrain: Terrain): {
  heights: Float32Array;
  colors: Float32Array;
} {
  const count = terrain.size.width * terrain.size.height;
  const heights = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  for (const cell of terrain.cells) {
    const index = cell.position.y * terrain.size.width + cell.position.x;
    heights[index] = cell.height;
    const [red, green, blue] = ColorToRgb(cell.color);
    colors[index * 3] = red;
    colors[index * 3 + 1] = green;
    colors[index * 3 + 2] = blue;
  }
  return { heights, colors };
}

function addVertex(
  positions: Float32Array,
  colors: Float32Array,
  cursor: number,
  x: number,
  y: number,
  z: number,
  red: number,
  green: number,
  blue: number,
): number {
  const offset = cursor * 3;
  positions[offset] = x;
  positions[offset + 1] = y;
  positions[offset + 2] = z;
  colors[offset] = red;
  colors[offset + 1] = green;
  colors[offset + 2] = blue;
  return cursor + 1;
}

export function addQuad(
  positions: Float32Array,
  colors: Float32Array,
  cursor: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
  dx: number,
  dy: number,
  dz: number,
  red: number,
  green: number,
  blue: number,
): number {
  let next = cursor;
  next = addVertex(positions, colors, next, ax, ay, az, red, green, blue);
  next = addVertex(positions, colors, next, bx, by, bz, red, green, blue);
  next = addVertex(positions, colors, next, cx, cy, cz, red, green, blue);
  next = addVertex(positions, colors, next, ax, ay, az, red, green, blue);
  next = addVertex(positions, colors, next, cx, cy, cz, red, green, blue);
  next = addVertex(positions, colors, next, dx, dy, dz, red, green, blue);
  return next;
}

function neighborLevel(
  terrain: Terrain,
  x: number,
  y: number,
  amplitudes: Float32Array,
): number {
  const cell = GetCell(terrain, { x, y });
  if (!cell) {
    return 0;
  }
  if (cell.height !== 0) {
    return cell.height;
  }
  return -(amplitudes[y * terrain.size.width + x] ?? 0);
}

function centerPositions(
  positions: Float32Array,
  width: number,
  height: number,
) {
  const offsetX = width / 2;
  const offsetZ = height / 2;
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = (positions[i] ?? 0) - offsetX;
    positions[i + 2] = (positions[i + 2] ?? 0) - offsetZ;
  }
}

export function buildLandMeshData(
  terrain: Terrain,
  amplitudes: Float32Array,
): LandMeshData {
  const { width, height } = terrain.size;
  const cellColors = new Float32Array(width * height * 3);

  for (const cell of terrain.cells) {
    const index = cell.position.y * width + cell.position.x;
    const [red, green, blue] = ColorToRgb(cell.color);
    cellColors[index * 3] = red;
    cellColors[index * 3 + 1] = green;
    cellColors[index * 3 + 2] = blue;
  }

  const maxVertices = width * height * 30;
  const rawPositions = new Float32Array(maxVertices * 3);
  const rawColors = new Float32Array(maxVertices * 3);
  let cursor = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const level = GetCell(terrain, { x, y })?.height ?? 0;
      if (level === 0) {
        continue;
      }
      const colorIndex = (y * width + x) * 3;
      const red = cellColors[colorIndex] ?? 0;
      const green = cellColors[colorIndex + 1] ?? 0;
      const blue = cellColors[colorIndex + 2] ?? 0;

      cursor = addQuad(
        rawPositions,
        rawColors,
        cursor,
        x,
        level,
        y,
        x,
        level,
        y + 1,
        x + 1,
        level,
        y + 1,
        x + 1,
        level,
        y,
        red,
        green,
        blue,
      );

      const east = neighborLevel(terrain, x + 1, y, amplitudes);
      if (level > east) {
        cursor = addQuad(
          rawPositions,
          rawColors,
          cursor,
          x + 1,
          east,
          y,
          x + 1,
          level,
          y,
          x + 1,
          level,
          y + 1,
          x + 1,
          east,
          y + 1,
          red,
          green,
          blue,
        );
      }

      const west = neighborLevel(terrain, x - 1, y, amplitudes);
      if (level > west) {
        cursor = addQuad(
          rawPositions,
          rawColors,
          cursor,
          x,
          west,
          y + 1,
          x,
          level,
          y + 1,
          x,
          level,
          y,
          x,
          west,
          y,
          red,
          green,
          blue,
        );
      }

      const south = neighborLevel(terrain, x, y + 1, amplitudes);
      if (level > south) {
        cursor = addQuad(
          rawPositions,
          rawColors,
          cursor,
          x,
          south,
          y + 1,
          x + 1,
          south,
          y + 1,
          x + 1,
          level,
          y + 1,
          x,
          level,
          y + 1,
          red,
          green,
          blue,
        );
      }

      const north = neighborLevel(terrain, x, y - 1, amplitudes);
      if (level > north) {
        cursor = addQuad(
          rawPositions,
          rawColors,
          cursor,
          x + 1,
          north,
          y,
          x,
          north,
          y,
          x,
          level,
          y,
          x + 1,
          level,
          y,
          red,
          green,
          blue,
        );
      }
    }
  }

  const positions = rawPositions.slice(0, cursor * 3);
  const colors = rawColors.slice(0, cursor * 3);
  centerPositions(positions, width, height);
  return { positions, colors, width, height };
}

function waterKind(
  terrain: Terrain,
  x: number,
  y: number,
): "out" | "water" | "land" {
  const cell = GetCell(terrain, { x, y });
  if (!cell) {
    return "out";
  }
  return cell.height === 0 ? "water" : "land";
}

function addWaterQuad(
  positions: number[],
  colors: number[],
  normals: number[],
  bindingVertex: number[],
  bindingCell: number[],
  bindingAbove: number[],
  corners: readonly [WaterCorner, WaterCorner, WaterCorner, WaterCorner],
  red: number,
  green: number,
  blue: number,
  nx: number,
  ny: number,
  nz: number,
) {
  for (const cornerIndex of [0, 1, 2, 0, 2, 3]) {
    const corner = corners[cornerIndex];
    const vertex = positions.length / 3;
    positions.push(corner.x, corner.y, corner.z);
    colors.push(red, green, blue);
    normals.push(nx, ny, nz);
    if (corner.cell !== null) {
      bindingVertex.push(vertex);
      bindingCell.push(corner.cell);
      bindingAbove.push(corner.above ? 1 : 0);
    }
  }
}

export function buildWaterMeshData(terrain: Terrain): WaterMeshData {
  const { width, height } = terrain.size;
  const positions: number[] = [];
  const colors: number[] = [];
  const normals: number[] = [];
  const bindingVertex: number[] = [];
  const bindingCell: number[] = [];
  const bindingAbove: number[] = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      const cell = terrain.cells[index];
      if (cell?.height !== 0) {
        continue;
      }
      const [red, green, blue] = ColorToRgb(cell.color);
      addWaterQuad(
        positions,
        colors,
        normals,
        bindingVertex,
        bindingCell,
        bindingAbove,
        [
          { x, y: 0, z: y, cell: index },
          { x, y: 0, z: y + 1, cell: index },
          { x: x + 1, y: 0, z: y + 1, cell: index },
          { x: x + 1, y: 0, z: y, cell: index },
        ],
        red,
        green,
        blue,
        0,
        1,
        0,
      );

      const east = waterKind(terrain, x + 1, y);
      if (east === "water") {
        addWaterQuad(
          positions,
          colors,
          normals,
          bindingVertex,
          bindingCell,
          bindingAbove,
          [
            { x: x + 1, y: 0, z: y, cell: index },
            { x: x + 1, y: 0, z: y, cell: index + 1 },
            { x: x + 1, y: 0, z: y + 1, cell: index + 1 },
            { x: x + 1, y: 0, z: y + 1, cell: index },
          ],
          red,
          green,
          blue,
          1,
          0,
          0,
        );
      } else if (east === "out") {
        addWaterQuad(
          positions,
          colors,
          normals,
          bindingVertex,
          bindingCell,
          bindingAbove,
          [
            { x: x + 1, y: 0, z: y, cell: null },
            { x: x + 1, y: 0, z: y, cell: index, above: true },
            { x: x + 1, y: 0, z: y + 1, cell: index, above: true },
            { x: x + 1, y: 0, z: y + 1, cell: null },
          ],
          red,
          green,
          blue,
          1,
          0,
          0,
        );
      }

      const south = waterKind(terrain, x, y + 1);
      if (south === "water") {
        addWaterQuad(
          positions,
          colors,
          normals,
          bindingVertex,
          bindingCell,
          bindingAbove,
          [
            { x, y: 0, z: y + 1, cell: index },
            { x: x + 1, y: 0, z: y + 1, cell: index },
            { x: x + 1, y: 0, z: y + 1, cell: index + width },
            { x, y: 0, z: y + 1, cell: index + width },
          ],
          red,
          green,
          blue,
          0,
          0,
          1,
        );
      } else if (south === "out") {
        addWaterQuad(
          positions,
          colors,
          normals,
          bindingVertex,
          bindingCell,
          bindingAbove,
          [
            { x, y: 0, z: y + 1, cell: null },
            { x: x + 1, y: 0, z: y + 1, cell: null },
            { x: x + 1, y: 0, z: y + 1, cell: index, above: true },
            { x, y: 0, z: y + 1, cell: index, above: true },
          ],
          red,
          green,
          blue,
          0,
          0,
          1,
        );
      }

      if (waterKind(terrain, x - 1, y) === "out") {
        addWaterQuad(
          positions,
          colors,
          normals,
          bindingVertex,
          bindingCell,
          bindingAbove,
          [
            { x, y: 0, z: y + 1, cell: null },
            { x, y: 0, z: y + 1, cell: index, above: true },
            { x, y: 0, z: y, cell: index, above: true },
            { x, y: 0, z: y, cell: null },
          ],
          red,
          green,
          blue,
          -1,
          0,
          0,
        );
      }

      if (waterKind(terrain, x, y - 1) === "out") {
        addWaterQuad(
          positions,
          colors,
          normals,
          bindingVertex,
          bindingCell,
          bindingAbove,
          [
            { x: x + 1, y: 0, z: y, cell: null },
            { x, y: 0, z: y, cell: null },
            { x, y: 0, z: y, cell: index, above: true },
            { x: x + 1, y: 0, z: y, cell: index, above: true },
          ],
          red,
          green,
          blue,
          0,
          0,
          -1,
        );
      }
    }
  }

  const positionArray = Float32Array.from(positions);
  centerPositions(positionArray, width, height);
  return {
    positions: positionArray,
    colors: Float32Array.from(colors),
    normals: Float32Array.from(normals),
    bindingVertex: Uint32Array.from(bindingVertex),
    bindingCell: Uint32Array.from(bindingCell),
    bindingAbove: Uint8Array.from(bindingAbove),
    width,
    height,
  };
}
