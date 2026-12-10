export type FlowOptions = {
  /**
   * Fixed process times for stations [1, 3, 4, 5, 6, 7] (seconds).
   * Omit to roll random delays from the seed.
   */
  stageMeans?: number[];
  /** Mean inter-arrival time at each input (seconds). */
  arrivalMean?: number;
  /** Travel time along each edge (seconds). */
  travelTime?: number;
  /** Queue length that counts toward a bottleneck. */
  queueThreshold?: number;
  /** Rolling utilization that counts toward a bottleneck. */
  utilizationThreshold?: number;
  /** How long the bottleneck signal must hold before scaling (seconds). */
  bottleneckHold?: number;
  /** Minimum time between scale-outs (seconds). */
  scaleCooldown?: number;
  /** Cap on parallel stations per scale group. */
  maxStationsPerStage?: number;
  /** Rolling window for utilization / throughput (seconds). */
  metricWindow?: number;
  /** When false, scale only via ScaleStage. Default true. */
  autoScale?: boolean;
  seed?: string;
};

export type NodeKind = "source" | "station" | "sink";

export type StationRecipe = "process" | "join";

export type FlowNode = {
  id: string;
  kind: NodeKind;
  label: string;
  recipe: StationRecipe | null;
  /** Scale group index for stations; -1 for IO. */
  stage: number;
  /** Left-to-right rank. */
  rank: number;
  /** 0 = upper path, 1 = lower path. */
  band: number;
  /** Vertical slot within the band. */
  slot: number;
  /** How many siblings share this band at this rank. */
  slotCount: number;
  queueLength: number;
  queueA: number;
  queueB: number;
  busy: boolean;
  /** Finished but waiting for downstream capacity. */
  blocked: boolean;
  utilization: number;
  processTime: number;
  processProgress: number;
};

export type FlowEdge = {
  from: string;
  to: string;
};

export type JobPhase = "travel" | "queued" | "serving";

export type FlowJob = {
  id: number;
  shape: number;
  phase: JobPhase;
  fromId: string;
  toId: string;
  progress: number;
  stationId: string | null;
  queueIndex: number;
  joinLane: "a" | "b" | null;
};

export type ScaleEvent = {
  stage: number;
  time: number;
  stationId: string;
  label: string;
};

export type FlowSnapshot = {
  time: number;
  stageCount: number;
  maxRank: number;
  nodes: FlowNode[];
  edges: FlowEdge[];
  jobs: FlowJob[];
  wip: number;
  completed: number;
  throughput: number;
  lastScale: ScaleEvent | null;
  scaleFlash: number;
};

export type FlowSystem = {
  Step(dt: number): void;
  Snapshot(): FlowSnapshot;
  ScaleStage(stage: number): boolean;
};
