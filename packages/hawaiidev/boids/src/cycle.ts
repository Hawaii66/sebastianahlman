import type { CycleConfig, Rule, SteeringConfig } from "./types";

/** Scales how long each visit to a mood lasts. */
export const DefaultCycle: CycleConfig = { period: 30 };

const AlignSpan = 0.52;
const ShiftSpan = 0.04;
const ScatterSpan = 0.03;
const LandSpan = 0.16;
const GroundSpan = 0.08;
const TakeoffSpan = 0.1;
const LandChance = 0.25;
/** Seconds of flight required after takeoff before another landing. */
const LandGap = 20;

export type CyclePhase =
  | "align"
  | "shift"
  | "scatter"
  | "land"
  | "ground"
  | "takeoff";

export type FlightMode = "align" | "scatter" | "land";

export type CycleScript = {
  random: () => number;
  phase: CyclePhase;
  elapsed: number;
  duration: number;
  from: number;
  to: number;
  mode: FlightMode;
  /** Seconds until landing may be chosen again. */
  landCooldown: number;
};

type Scales = {
  separationWeight: number;
  separationRadius: number;
  alignmentWeight: number;
  alignmentRadius: number;
  cohesionWeight: number;
  cohesionRadius: number;
};

function SmoothStep(value: number): number {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
}

function Span(fraction: number, period: number): number {
  return Math.max(fraction * period, 1e-3);
}

/**
 * Next mood after the current one.
 * Align and scatter trade places three times out of four.
 * Landing is the other choice, and a landing always returns to scatter.
 */
export function NextFlight(from: FlightMode, roll: number): FlightMode {
  if (from === "land") {
    return "scatter";
  }
  if (roll < LandChance) {
    return "land";
  }
  return from === "align" ? "scatter" : "align";
}

function Hold(
  mode: "align" | "scatter",
  align: number,
  period: number,
): Omit<CycleScript, "random" | "landCooldown"> {
  return {
    phase: mode,
    elapsed: 0,
    duration: Span(mode === "align" ? AlignSpan : ScatterSpan, period),
    from: align,
    to: align,
    mode,
  };
}

function Visit(
  phase: CyclePhase,
  mode: FlightMode,
  fraction: number,
  from: number,
  to: number,
  period: number,
): Omit<CycleScript, "random" | "landCooldown"> {
  return {
    phase,
    elapsed: 0,
    duration: Span(fraction, period),
    from,
    to,
    mode,
  };
}

function Follow(
  script: CycleScript,
  period: number,
): Omit<CycleScript, "random" | "landCooldown"> {
  if (script.phase === "shift") {
    return script.to >= 0.5
      ? Hold("align", 1, period)
      : Hold("scatter", 0, period);
  }
  if (script.phase === "land") {
    return Visit("ground", "land", GroundSpan, 0, 0, period);
  }
  if (script.phase === "ground") {
    return Visit("takeoff", "land", TakeoffSpan, 0, 0, period);
  }
  if (script.phase === "takeoff") {
    script.landCooldown = LandGap;
    return Hold("scatter", 0, period);
  }
  const mode = script.mode === "scatter" ? "scatter" : "align";
  let next = NextFlight(mode, script.random());
  if (next === "land" && script.landCooldown > 0) {
    next = mode === "align" ? "scatter" : "align";
  }
  if (next === "land") {
    return Visit("land", "land", LandSpan, 0, 0, period);
  }
  return Visit(
    "shift",
    next,
    ShiftSpan,
    script.to,
    next === "align" ? 1 : 0,
    period,
  );
}

export function CreateScript(
  random: () => number,
  period: number,
): CycleScript {
  return {
    ...Hold("align", 1, period),
    random,
    landCooldown: 0,
  };
}

export function AdvanceScript(
  script: CycleScript,
  dt: number,
  period: number,
): void {
  script.elapsed += dt;
  if (script.landCooldown > 0) {
    script.landCooldown = Math.max(0, script.landCooldown - dt);
  }
  let guard = 0;
  while (script.elapsed >= script.duration && guard < 8) {
    script.elapsed -= script.duration;
    const random = script.random;
    Object.assign(script, Follow(script, period), { random });
    guard += 1;
  }
}

/** 1 while the flock is schooling, 0 while it is breaking apart or landing. */
export function ScriptAlign(script: CycleScript): number {
  const t =
    script.duration <= 0
      ? 1
      : Math.min(1, Math.max(0, script.elapsed / script.duration));
  const blend = script.phase === "shift" ? SmoothStep(t) : t;
  return script.from + (script.to - script.from) * blend;
}

function ScalesAt(align: number): Scales {
  const separate = 1 - align;
  return {
    separationWeight: 0.2 + 1.1 * separate,
    separationRadius: 0.75 + 0.55 * separate,
    alignmentWeight: 0.15 + 1.75 * align,
    alignmentRadius: 0.8 + 0.6 * align,
    cohesionWeight: 0.08 + 0.5 * align,
    cohesionRadius: 0.55 + 0.45 * align,
  };
}

function ScaleRule(rule: Rule, weight: number, radius: number): Rule {
  return {
    weight: rule.weight * weight,
    radius: rule.radius * radius,
  };
}

export function ModulateSteering(
  steering: SteeringConfig,
  align: number | null,
): SteeringConfig {
  if (align === null) {
    return steering;
  }
  const scales = ScalesAt(align);
  return {
    ...steering,
    separation: ScaleRule(
      steering.separation,
      scales.separationWeight,
      scales.separationRadius,
    ),
    alignment: ScaleRule(
      steering.alignment,
      scales.alignmentWeight,
      scales.alignmentRadius,
    ),
    cohesion: ScaleRule(
      steering.cohesion,
      scales.cohesionWeight,
      scales.cohesionRadius,
    ),
  };
}

export function SteeringFactor(
  align: number | null,
  rule: "separation" | "alignment" | "cohesion",
  field: "weight" | "radius",
): number {
  if (align === null) {
    return 1;
  }
  const scales = ScalesAt(align);
  if (rule === "separation") {
    return field === "weight"
      ? scales.separationWeight
      : scales.separationRadius;
  }
  if (rule === "alignment") {
    return field === "weight" ? scales.alignmentWeight : scales.alignmentRadius;
  }
  return field === "weight" ? scales.cohesionWeight : scales.cohesionRadius;
}
