export type Size = {
    width: number,
    height: number
}

export type Position = {
    x: number,
    y: number
}

export type Height = {
    baseHeight: number
    heightVariation: number
}

export type HeightBand = Height &{
    noiseHeight: number,
    colors: string[],
}

export type HeightOptions = {
    bands: HeightBand[]
}

export type NoiseOptions = {
    octaves: number,
    persistence: number,
    lacunarity: number
    scale: number
}

export type TerrainOptions = {
    size: Size,
    seed: string,
    noise: NoiseOptions
    height: HeightOptions
}

export type TerrainOptionsWithDefaults = (seed:string) => TerrainOptions

export type Cell = {
    color: string,
    height: number,
    position: Position,
    heightBand:HeightBand
}

export type Terrain = {
    cells: Cell[],
    size: Size
}

export type SampleNoise = (position:Position) => number;
