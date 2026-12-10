import { CreateRandom, Exp } from "./rng";
import type {
  FlowEdge,
  FlowJob,
  FlowNode,
  FlowOptions,
  FlowSnapshot,
  FlowSystem,
  ScaleEvent,
  StationRecipe,
} from "./types";

/**
 * Diagram:
 * in1 => 1
 * 1 => 3, 6
 * 3 => 4, 7
 * 4 => out
 * in2, in3 => 5
 * 5 => 6
 * 6 => 7
 * 7 => out
 */
const GroupCount = 6;
const DefaultArrivalMean = 0.36;
const DefaultTravelTime = 0.4;
const DefaultQueueThreshold = 3;
const DefaultUtilizationThreshold = 0.88;
const DefaultBottleneckHold = 1.4;
const DefaultScaleCooldown = 2.8;
const DefaultMaxStations = 5;
const DefaultMetricWindow = 8;
const ShapeCount = 4;
const ProcessTimeMin = 0.4;
const ProcessTimeSpan = 1.5;
/** Max items at a station (queued + serving + inbound). */
const MaxItemsPerNode = 10;
/** Per join-lane cap so one input can't fill the node and deadlock. */
const MaxItemsPerLane = 5;

/** Groups: 1, 3, 4, 5, 6, 7 — four columns: 1/5 | 3/6 | 4/7 | OUT. */
const GroupMeta = [
  { label: "1", recipe: "process" as const, rank: 1, band: 0 },
  { label: "3", recipe: "process" as const, rank: 2, band: 0 },
  { label: "4", recipe: "process" as const, rank: 3, band: 0 },
  { label: "5", recipe: "join" as const, rank: 1, band: 1 },
  { label: "6", recipe: "join" as const, rank: 2, band: 1 },
  { label: "7", recipe: "join" as const, rank: 3, band: 1 },
];

type JoinLane = "a" | "b";

type PendingSend = {
  group: number;
  joinLane: JoinLane | null;
  shape: number;
};

type Station = {
  id: string;
  group: number;
  label: string;
  recipe: StationRecipe;
  rank: number;
  band: number;
  slot: number;
  mean: number;
  queue: number[];
  queueA: number[];
  queueB: number[];
  serving: number | null;
  serveLeft: number;
  serveTotal: number;
  /** Finished current part but downstream is full. */
  blocked: boolean;
  /** Fork copies still waiting for downstream capacity. */
  pending: PendingSend[];
  busyAcc: number;
  bottleneckAcc: number;
};

type InternalJob = {
  id: number;
  shape: number;
  phase: "travel" | "queued" | "serving";
  fromId: string;
  toId: string;
  progress: number;
  travelLeft: number;
  travelTotal: number;
  stationId: string | null;
  joinLane: JoinLane | null;
};

type CompletionMark = { time: number };

type Internal = {
  random: () => number;
  groupMeans: number[];
  arrivalMean: number;
  travelTime: number;
  queueThreshold: number;
  utilizationThreshold: number;
  bottleneckHold: number;
  scaleCooldown: number;
  maxStationsPerStage: number;
  metricWindow: number;
  time: number;
  nextArrivalIn1: number;
  nextArrivalIn2: number;
  nextArrivalIn3: number;
  nextJobId: number;
  groups: Station[][];
  jobs: Map<number, InternalJob>;
  completed: number;
  completions: CompletionMark[];
  lastScale: ScaleEvent | null;
  scaleFlash: number;
  scaleCooldownLeft: number;
  autoScale: boolean;
};

function StationId(group: number, slot: number): string {
  return `g${group}-${slot}`;
}

function RandomGroupMeans(random: () => number): number[] {
  const means: number[] = [];
  for (let i = 0; i < GroupCount; i += 1) {
    means.push(ProcessTimeMin + random() * ProcessTimeSpan);
  }
  return means;
}

function MakeStation(group: number, slot: number, mean: number): Station {
  const meta = GroupMeta[group];
  if (!meta) throw new Error(`MakeStation: bad group ${group}`);
  return {
    id: StationId(group, slot),
    group,
    label: meta.label,
    recipe: meta.recipe,
    rank: meta.rank,
    band: meta.band,
    slot,
    mean,
    queue: [],
    queueA: [],
    queueB: [],
    serving: null,
    serveLeft: 0,
    serveTotal: 0,
    blocked: false,
    pending: [],
    busyAcc: 0,
    bottleneckAcc: 0,
  };
}

function MakeGroups(means: number[]): Station[][] {
  return means.map((mean, group) => [MakeStation(group, 0, mean)]);
}

function QueueLoad(station: Station): number {
  if (station.recipe === "join") {
    return (
      station.queueA.length +
      station.queueB.length +
      (station.serving === null ? 0 : 1)
    );
  }
  return station.queue.length + (station.serving === null ? 0 : 1);
}

function WaitingCount(station: Station): number {
  if (station.recipe === "join") {
    return station.queueA.length + station.queueB.length;
  }
  return station.queue.length;
}

function Occupancy(station: Station): number {
  return WaitingCount(station) + (station.serving === null ? 0 : 1);
}

function IncomingCount(internal: Internal, stationId: string): number {
  let count = 0;
  for (const job of internal.jobs.values()) {
    if (job.phase === "travel" && job.toId === stationId) count += 1;
  }
  return count;
}

function EffectiveLoad(internal: Internal, station: Station): number {
  return Occupancy(station) + IncomingCount(internal, station.id);
}

function IncomingLaneCount(
  internal: Internal,
  stationId: string,
  lane: JoinLane,
): number {
  let count = 0;
  for (const job of internal.jobs.values()) {
    if (
      job.phase === "travel" &&
      job.toId === stationId &&
      job.joinLane === lane
    ) {
      count += 1;
    }
  }
  return count;
}

function HasRoom(
  internal: Internal,
  station: Station,
  extra = 1,
  joinLane: JoinLane | null = null,
): boolean {
  if (EffectiveLoad(internal, station) + extra > MaxItemsPerNode) {
    return false;
  }
  if (station.recipe === "join" && joinLane) {
    const queued =
      joinLane === "a" ? station.queueA.length : station.queueB.length;
    const inbound = IncomingLaneCount(internal, station.id, joinLane);
    if (queued + inbound + extra > MaxItemsPerLane) return false;
  }
  return true;
}

function PickStation(
  stations: Station[],
  random: () => number,
  internal?: Internal,
  joinLane: JoinLane | null = null,
): Station | null {
  let bestLoad = Number.POSITIVE_INFINITY;
  const candidates: Station[] = [];
  for (const station of stations) {
    if (internal && !HasRoom(internal, station, 1, joinLane)) continue;
    const load = internal
      ? EffectiveLoad(internal, station)
      : QueueLoad(station);
    if (load < bestLoad) {
      bestLoad = load;
      candidates.length = 0;
      candidates.push(station);
    } else if (load === bestLoad) {
      candidates.push(station);
    }
  }
  if (candidates.length === 0) return null;
  const index = Math.min(
    candidates.length - 1,
    Math.floor(random() * candidates.length),
  );
  return candidates[index] ?? null;
}

function AllStations(internal: Internal): Station[] {
  const list: Station[] = [];
  for (const group of internal.groups) {
    for (const station of group) list.push(station);
  }
  return list;
}

function FindStation(internal: Internal, id: string): Station | null {
  for (const station of AllStations(internal)) {
    if (station.id === id) return station;
  }
  return null;
}

function LaunchTravel(
  internal: Internal,
  job: InternalJob,
  fromId: string,
  toId: string,
  joinLane: JoinLane | null = null,
) {
  job.phase = "travel";
  job.fromId = fromId;
  job.toId = toId;
  job.progress = 0;
  job.travelTotal = internal.travelTime;
  job.travelLeft = internal.travelTime;
  job.stationId = null;
  job.joinLane = joinLane;
}

/** 0 = IN1 lineage (circle), 1 = IN2 (square), 2 = IN3 (triangle). */
function NewJob(
  internal: Internal,
  fromId: string,
  toId: string,
  joinLane: JoinLane | null = null,
  shape = 0,
): InternalJob {
  const job: InternalJob = {
    id: internal.nextJobId,
    shape: Math.min(ShapeCount - 1, Math.max(0, shape)),
    phase: "travel",
    fromId,
    toId,
    progress: 0,
    travelTotal: internal.travelTime,
    travelLeft: internal.travelTime,
    stationId: null,
    joinLane,
  };
  internal.nextJobId += 1;
  internal.jobs.set(job.id, job);
  return job;
}

function StartService(internal: Internal, station: Station, jobId: number) {
  const job = internal.jobs.get(jobId);
  if (!job) return;
  station.serving = jobId;
  station.serveTotal = station.mean;
  station.serveLeft = station.mean;
  job.phase = "serving";
  job.stationId = station.id;
  job.fromId = station.id;
  job.toId = station.id;
  job.progress = 1;
  job.joinLane = null;
}

function MarkQueued(
  internal: Internal,
  station: Station,
  jobId: number,
  joinLane: JoinLane | null,
) {
  const job = internal.jobs.get(jobId);
  if (!job) return;
  job.phase = "queued";
  job.stationId = station.id;
  job.fromId = station.id;
  job.toId = station.id;
  job.progress = 1;
  job.joinLane = joinLane;
}

function TryStartJoin(internal: Internal, station: Station) {
  if (station.recipe !== "join") return;
  if (station.serving !== null) return;
  if (station.queueA.length === 0 || station.queueB.length === 0) return;

  const fromA = station.queueA.shift();
  const fromB = station.queueB.shift();
  if (fromA === undefined || fromB === undefined) return;

  internal.jobs.delete(fromB);
  StartService(internal, station, fromA);
}

function ArriveProcess(internal: Internal, station: Station, jobId: number) {
  if (station.serving === null && station.queue.length === 0) {
    StartService(internal, station, jobId);
    return;
  }
  station.queue.push(jobId);
  MarkQueued(internal, station, jobId, null);
}

function ArriveJoin(
  internal: Internal,
  station: Station,
  jobId: number,
  lane: JoinLane,
) {
  if (lane === "a") {
    station.queueA.push(jobId);
    MarkQueued(internal, station, jobId, "a");
  } else {
    station.queueB.push(jobId);
    MarkQueued(internal, station, jobId, "b");
  }
  TryStartJoin(internal, station);
}

function ArriveAtStation(
  internal: Internal,
  station: Station,
  jobId: number,
  joinLane: JoinLane | null,
) {
  const lane = joinLane ?? (station.recipe === "join" ? "a" : null);
  if (Occupancy(station) >= MaxItemsPerNode) {
    const job = internal.jobs.get(jobId);
    if (!job) return;
    job.travelLeft = 0.2;
    job.progress = 0;
    return;
  }
  if (
    station.recipe === "join" &&
    lane &&
    (lane === "a" ? station.queueA.length : station.queueB.length) >=
      MaxItemsPerLane
  ) {
    const job = internal.jobs.get(jobId);
    if (!job) return;
    job.travelLeft = 0.2;
    job.progress = 0;
    return;
  }
  if (station.recipe === "join") {
    ArriveJoin(internal, station, jobId, lane ?? "a");
    return;
  }
  ArriveProcess(internal, station, jobId);
}

type ForkTarget = { group: number; joinLane: JoinLane | null };

function TryFork(
  internal: Internal,
  station: Station,
  job: InternalJob,
  targets: ForkTarget[],
): boolean {
  let jobUsed = false;
  for (const target of targets) {
    const group = internal.groups[target.group];
    if (!group) {
      station.pending.push({
        group: target.group,
        joinLane: target.joinLane,
        shape: job.shape,
      });
      continue;
    }
    const dest = PickStation(
      group,
      internal.random,
      internal,
      target.joinLane,
    );
    if (!dest) {
      station.pending.push({
        group: target.group,
        joinLane: target.joinLane,
        shape: job.shape,
      });
      continue;
    }
    if (!jobUsed) {
      LaunchTravel(internal, job, station.id, dest.id, target.joinLane);
      jobUsed = true;
    } else {
      NewJob(internal, station.id, dest.id, target.joinLane, job.shape);
    }
  }
  return jobUsed;
}

function FlushPending(internal: Internal, station: Station) {
  while (station.pending.length > 0) {
    const next = station.pending[0];
    if (!next) break;
    const group = internal.groups[next.group];
    if (!group) break;
    const dest = PickStation(
      group,
      internal.random,
      internal,
      next.joinLane,
    );
    if (!dest) break;
    NewJob(internal, station.id, dest.id, next.joinLane, next.shape);
    station.pending.shift();
  }
  if (
    station.pending.length === 0 &&
    station.serving === null &&
    station.blocked
  ) {
    station.blocked = false;
    PullNext(internal, station);
  }
}

/** Try to release a finished part. Returns false when downstream is full. */
function TryRouteAfterService(
  internal: Internal,
  station: Station,
  job: InternalJob,
): boolean {
  // 1 => 3, 6
  if (station.group === 0) {
    return TryFork(internal, station, job, [
      { group: 1, joinLane: null },
      { group: 4, joinLane: "b" },
    ]);
  }

  // 3 => 4, 7
  if (station.group === 1) {
    return TryFork(internal, station, job, [
      { group: 2, joinLane: null },
      { group: 5, joinLane: "a" },
    ]);
  }

  // 5 => 6
  if (station.group === 3) {
    const s6 = internal.groups[4];
    if (!s6) return false;
    const to6 = PickStation(s6, internal.random, internal, "a");
    if (!to6) return false;
    LaunchTravel(internal, job, station.id, to6.id, "a");
    return true;
  }

  // 6 => 7
  if (station.group === 4) {
    const s7 = internal.groups[5];
    if (!s7) return false;
    const to7 = PickStation(s7, internal.random, internal, "b");
    if (!to7) return false;
    LaunchTravel(internal, job, station.id, to7.id, "b");
    return true;
  }

  // 4 / 7 => out (unlimited)
  LaunchTravel(internal, job, station.id, "out");
  return true;
}

function PullNext(internal: Internal, station: Station) {
  if (
    station.blocked ||
    station.serving !== null ||
    station.pending.length > 0
  ) {
    return;
  }
  if (station.recipe === "join") {
    TryStartJoin(internal, station);
    return;
  }
  if (station.queue.length === 0) return;
  const nextId = station.queue.shift();
  if (nextId !== undefined) StartService(internal, station, nextId);
}

function TryRelease(internal: Internal, station: Station): boolean {
  const jobId = station.serving;
  if (jobId === null) return true;
  const job = internal.jobs.get(jobId);
  if (!job) {
    station.serving = null;
    station.serveLeft = 0;
    station.serveTotal = 0;
    station.blocked = station.pending.length > 0;
    if (!station.blocked) PullNext(internal, station);
    return true;
  }
  if (!TryRouteAfterService(internal, station, job)) {
    station.blocked = true;
    station.serveLeft = 0;
    return false;
  }
  station.serving = null;
  station.serveLeft = 0;
  station.serveTotal = 0;
  station.blocked = station.pending.length > 0;
  if (!station.blocked) PullNext(internal, station);
  return true;
}

function CompleteJob(internal: Internal, jobId: number) {
  internal.jobs.delete(jobId);
  internal.completed += 1;
  internal.completions.push({ time: internal.time });
}

function PruneMetrics(internal: Internal) {
  const cutoff = internal.time - internal.metricWindow;
  while (internal.completions.length > 0) {
    const first = internal.completions[0];
    if (!first || first.time >= cutoff) break;
    internal.completions.shift();
  }
}

function TrySpawnIn1(internal: Internal): boolean {
  const group = internal.groups[0];
  if (!group) return false;
  const target = PickStation(group, internal.random, internal);
  if (!target) return false;
  NewJob(internal, "in1", target.id, null, 0);
  return true;
}

function TrySpawnIn2(internal: Internal): boolean {
  const group = internal.groups[3];
  if (!group) return false;
  const target = PickStation(group, internal.random, internal, "a");
  if (!target) return false;
  NewJob(internal, "in2", target.id, "a", 1);
  return true;
}

function TrySpawnIn3(internal: Internal): boolean {
  const group = internal.groups[3];
  if (!group) return false;
  const target = PickStation(group, internal.random, internal, "b");
  if (!target) return false;
  NewJob(internal, "in3", target.id, "b", 2);
  return true;
}

function StepArrivals(internal: Internal, dt: number) {
  internal.nextArrivalIn1 -= dt;
  internal.nextArrivalIn2 -= dt;
  internal.nextArrivalIn3 -= dt;

  let guard = 0;
  while (internal.nextArrivalIn1 <= 0 && guard < 20) {
    if (!TrySpawnIn1(internal)) {
      internal.nextArrivalIn1 = 0.08;
      break;
    }
    internal.nextArrivalIn1 += Exp(internal.random, internal.arrivalMean);
    guard += 1;
  }
  guard = 0;
  while (internal.nextArrivalIn2 <= 0 && guard < 20) {
    if (!TrySpawnIn2(internal)) {
      internal.nextArrivalIn2 = 0.08;
      break;
    }
    internal.nextArrivalIn2 += Exp(internal.random, internal.arrivalMean * 1.05);
    guard += 1;
  }
  guard = 0;
  while (internal.nextArrivalIn3 <= 0 && guard < 20) {
    if (!TrySpawnIn3(internal)) {
      internal.nextArrivalIn3 = 0.08;
      break;
    }
    internal.nextArrivalIn3 += Exp(internal.random, internal.arrivalMean * 1.1);
    guard += 1;
  }
}

function StepTravelAndService(internal: Internal, dt: number) {
  const arrivals: Array<{
    jobId: number;
    stationId: string;
    joinLane: JoinLane | null;
  }> = [];
  const finishedTravel: number[] = [];

  for (const job of internal.jobs.values()) {
    if (job.phase !== "travel") continue;
    job.travelLeft -= dt;
    job.progress =
      job.travelTotal > 0
        ? 1 - Math.max(0, job.travelLeft) / job.travelTotal
        : 1;
    if (job.travelLeft <= 0) {
      job.progress = 1;
      if (job.toId === "out") finishedTravel.push(job.id);
      else {
        arrivals.push({
          jobId: job.id,
          stationId: job.toId,
          joinLane: job.joinLane,
        });
      }
    }
  }

  for (const jobId of finishedTravel) CompleteJob(internal, jobId);

  for (const arrival of arrivals) {
    const station = FindStation(internal, arrival.stationId);
    if (!station) {
      internal.jobs.delete(arrival.jobId);
      continue;
    }
    ArriveAtStation(internal, station, arrival.jobId, arrival.joinLane);
  }

  for (const station of AllStations(internal)) {
    FlushPending(internal, station);
    if (station.serving === null) continue;
    station.busyAcc += dt;
    if (!station.blocked) {
      station.serveLeft -= dt;
    }
    if (station.serveLeft <= 0 || station.blocked) {
      TryRelease(internal, station);
    }
  }
}

function GroupBusyFraction(group: Station[]): number {
  if (group.length === 0) return 0;
  let busy = 0;
  for (const station of group) {
    if (station.serving !== null) busy += 1;
  }
  return busy / group.length;
}

function GroupQueue(group: Station[]): number {
  let total = 0;
  for (const station of group) total += WaitingCount(station);
  return total;
}

function ScaleStageInternal(internal: Internal, groupIndex: number): boolean {
  const group = internal.groups[groupIndex];
  if (!group) return false;
  if (group.length >= internal.maxStationsPerStage) return false;

  const mean = internal.groupMeans[groupIndex] ?? group[0]?.mean ?? 1;
  const station = MakeStation(groupIndex, group.length, mean);
  group.push(station);
  for (const existing of group) existing.bottleneckAcc = 0;

  internal.lastScale = {
    stage: groupIndex,
    time: internal.time,
    stationId: station.id,
    label: station.label,
  };
  internal.scaleFlash = 1;
  internal.scaleCooldownLeft = internal.scaleCooldown;
  return true;
}

function MaybeAutoScale(internal: Internal, dt: number) {
  if (!internal.autoScale) return;
  if (internal.scaleCooldownLeft > 0) {
    internal.scaleCooldownLeft = Math.max(0, internal.scaleCooldownLeft - dt);
    return;
  }

  let bestGroup = -1;
  let bestScore = -1;
  for (let groupIndex = 0; groupIndex < internal.groups.length; groupIndex += 1) {
    const group = internal.groups[groupIndex];
    if (!group || group.length >= internal.maxStationsPerStage) continue;

    const util = GroupBusyFraction(group);
    const queue = GroupQueue(group);
    const pressurized =
      util >= internal.utilizationThreshold && queue >= internal.queueThreshold;

    for (const station of group) {
      if (pressurized) station.bottleneckAcc += dt;
      else station.bottleneckAcc = Math.max(0, station.bottleneckAcc - dt * 0.5);
    }

    const hold = group.reduce((max, s) => Math.max(max, s.bottleneckAcc), 0);
    if (hold >= internal.bottleneckHold) {
      const score = hold + queue * 0.1 + util;
      if (score > bestScore) {
        bestScore = score;
        bestGroup = groupIndex;
      }
    }
  }

  if (bestGroup >= 0) ScaleStageInternal(internal, bestGroup);
}

function ProcessProgress(station: Station): number {
  if (station.serving === null || station.serveTotal <= 0) return 0;
  if (station.blocked) return 1;
  return Math.min(1, Math.max(0, 1 - station.serveLeft / station.serveTotal));
}

function BuildNodes(internal: Internal): FlowNode[] {
  const window = Math.max(1e-6, internal.metricWindow);
  const nodes: FlowNode[] = [
    {
      id: "in1",
      kind: "source",
      label: "IN1",
      recipe: null,
      stage: -1,
      rank: 0,
      band: 0,
      slot: 0,
      slotCount: 3,
      queueLength: 0,
      queueA: 0,
      queueB: 0,
      busy: true,
      blocked: false,
      utilization: 1,
      processTime: 0,
      processProgress: 0,
    },
    {
      id: "in2",
      kind: "source",
      label: "IN2",
      recipe: null,
      stage: -1,
      rank: 0,
      band: 0,
      slot: 1,
      slotCount: 3,
      queueLength: 0,
      queueA: 0,
      queueB: 0,
      busy: true,
      blocked: false,
      utilization: 1,
      processTime: 0,
      processProgress: 0,
    },
    {
      id: "in3",
      kind: "source",
      label: "IN3",
      recipe: null,
      stage: -1,
      rank: 0,
      band: 0,
      slot: 2,
      slotCount: 3,
      queueLength: 0,
      queueA: 0,
      queueB: 0,
      busy: true,
      blocked: false,
      utilization: 1,
      processTime: 0,
      processProgress: 0,
    },
  ];

  for (const group of internal.groups) {
    const slotCount = Math.max(1, group.length);
    for (const station of group) {
      nodes.push({
        id: station.id,
        kind: "station",
        label: station.label,
        recipe: station.recipe,
        stage: station.group,
        rank: station.rank,
        band: station.band,
        slot: station.slot,
        slotCount,
        queueLength: WaitingCount(station),
        queueA: station.queueA.length,
        queueB: station.queueB.length,
        busy: station.serving !== null,
        blocked: station.blocked,
        utilization: Math.min(1, station.busyAcc / window),
        processTime: station.mean,
        processProgress: ProcessProgress(station),
      });
    }
  }

  nodes.push({
    id: "out",
    kind: "sink",
    label: "OUT",
    recipe: null,
    stage: GroupCount,
    rank: 4,
    band: 0,
    slot: 0,
    slotCount: 1,
    queueLength: 0,
    queueA: 0,
    queueB: 0,
    busy: false,
    blocked: false,
    utilization: 0,
    processTime: 0,
    processProgress: 0,
  });

  return nodes;
}

function BuildEdges(internal: Internal): FlowEdge[] {
  const edges: FlowEdge[] = [];
  const g = internal.groups;
  const s1 = g[0] ?? [];
  const s3 = g[1] ?? [];
  const s4 = g[2] ?? [];
  const s5 = g[3] ?? [];
  const s6 = g[4] ?? [];
  const s7 = g[5] ?? [];

  for (const station of s1) edges.push({ from: "in1", to: station.id });
  for (const a of s1) {
    for (const b of s3) edges.push({ from: a.id, to: b.id });
    for (const b of s6) edges.push({ from: a.id, to: b.id });
  }
  for (const station of s5) {
    edges.push({ from: "in2", to: station.id });
    edges.push({ from: "in3", to: station.id });
  }
  for (const a of s5) for (const b of s6) edges.push({ from: a.id, to: b.id });
  for (const a of s3) {
    for (const b of s4) edges.push({ from: a.id, to: b.id });
    for (const b of s7) edges.push({ from: a.id, to: b.id });
  }
  for (const a of s6) for (const b of s7) edges.push({ from: a.id, to: b.id });
  for (const station of s4) edges.push({ from: station.id, to: "out" });
  for (const station of s7) edges.push({ from: station.id, to: "out" });
  return edges;
}

function BuildJobs(internal: Internal): FlowJob[] {
  const jobs: FlowJob[] = [];
  const queueIndex = new Map<number, number>();

  for (const station of AllStations(internal)) {
    if (station.recipe === "join") {
      station.queueA.forEach((jobId, index) => queueIndex.set(jobId, index));
      station.queueB.forEach((jobId, index) => queueIndex.set(jobId, index));
    } else {
      station.queue.forEach((jobId, index) => queueIndex.set(jobId, index));
    }
  }

  for (const job of internal.jobs.values()) {
    jobs.push({
      id: job.id,
      shape: job.shape,
      phase: job.phase,
      fromId: job.fromId,
      toId: job.toId,
      progress: job.progress,
      stationId: job.stationId,
      queueIndex: queueIndex.get(job.id) ?? 0,
      joinLane: job.joinLane,
    });
  }
  return jobs;
}

function SnapshotInternal(internal: Internal): FlowSnapshot {
  PruneMetrics(internal);
  const nodes = BuildNodes(internal);
  let maxRank = 0;
  for (const node of nodes) maxRank = Math.max(maxRank, node.rank);
  const window = Math.max(
    1e-6,
    Math.min(internal.metricWindow, internal.time || 1e-6),
  );
  return {
    time: internal.time,
    stageCount: GroupCount,
    maxRank,
    nodes,
    edges: BuildEdges(internal),
    jobs: BuildJobs(internal),
    wip: internal.jobs.size,
    completed: internal.completed,
    throughput: internal.completions.length / window,
    lastScale: internal.lastScale,
    scaleFlash: internal.scaleFlash,
  };
}

function DecayBusyAcc(internal: Internal, dt: number) {
  const decay = dt / Math.max(1e-6, internal.metricWindow);
  for (const station of AllStations(internal)) {
    station.busyAcc = Math.max(0, station.busyAcc * (1 - decay));
  }
}

export const FlowDefaults = {
  stageCount: GroupCount,
  arrivalMean: DefaultArrivalMean,
  travelTime: DefaultTravelTime,
  queueThreshold: DefaultQueueThreshold,
  utilizationThreshold: DefaultUtilizationThreshold,
  bottleneckHold: DefaultBottleneckHold,
  scaleCooldown: DefaultScaleCooldown,
  maxStationsPerStage: DefaultMaxStations,
  metricWindow: DefaultMetricWindow,
  processTimeMin: ProcessTimeMin,
  processTimeSpan: ProcessTimeSpan,
  maxItemsPerNode: MaxItemsPerNode,
} as const;

export function CreateFlow(options: FlowOptions = {}): FlowSystem {
  const random = CreateRandom(options.seed);
  const groupMeans = options.stageMeans ?? RandomGroupMeans(random);
  while (groupMeans.length < GroupCount) {
    groupMeans.push(ProcessTimeMin + random() * ProcessTimeSpan);
  }

  const means = groupMeans.slice(0, GroupCount);
  const internal: Internal = {
    random,
    groupMeans: means,
    arrivalMean: options.arrivalMean ?? DefaultArrivalMean,
    travelTime: options.travelTime ?? DefaultTravelTime,
    queueThreshold: options.queueThreshold ?? DefaultQueueThreshold,
    utilizationThreshold:
      options.utilizationThreshold ?? DefaultUtilizationThreshold,
    bottleneckHold: options.bottleneckHold ?? DefaultBottleneckHold,
    scaleCooldown: options.scaleCooldown ?? DefaultScaleCooldown,
    maxStationsPerStage: options.maxStationsPerStage ?? DefaultMaxStations,
    metricWindow: options.metricWindow ?? DefaultMetricWindow,
    time: 0,
    nextArrivalIn1: 0,
    nextArrivalIn2: 0,
    nextArrivalIn3: 0,
    nextJobId: 1,
    groups: MakeGroups(means),
    jobs: new Map(),
    completed: 0,
    completions: [],
    lastScale: null,
    scaleFlash: 0,
    scaleCooldownLeft: 0,
    autoScale: options.autoScale ?? true,
  };

  return {
    Step(dt: number) {
      if (!(dt > 0)) return;
      const step = Math.min(dt, 0.25);
      internal.time += step;
      internal.scaleFlash = Math.max(0, internal.scaleFlash - step / 0.85);
      StepArrivals(internal, step);
      StepTravelAndService(internal, step);
      DecayBusyAcc(internal, step);
      MaybeAutoScale(internal, step);
      PruneMetrics(internal);
    },
    Snapshot() {
      return SnapshotInternal(internal);
    },
    ScaleStage(stage: number) {
      return ScaleStageInternal(internal, stage);
    },
  };
}
