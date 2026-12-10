import { describe, expect, it } from "vitest";
import { CreateFlow } from "./index";

function Run(flow: ReturnType<typeof CreateFlow>, seconds: number, dt = 1 / 60) {
  const steps = Math.ceil(seconds / dt);
  for (let i = 0; i < steps; i += 1) {
    flow.Step(dt);
  }
}

describe("flow DES graph", () => {
  it("matches the diagram without station 2", () => {
    const flow = CreateFlow({
      seed: "topo",
      stageMeans: [0.5, 0.5, 0.5, 0.6, 0.6, 0.7],
      autoScale: false,
    });
    const snap = flow.Snapshot();
    const labels = snap.nodes
      .filter((node) => node.kind === "station")
      .map((node) => node.label)
      .sort();
    expect(labels).toEqual(["1", "3", "4", "5", "6", "7"]);
    expect(
      snap.edges.some((e) => e.from.startsWith("g0-") && e.to.startsWith("g1-")),
    ).toBe(true);
    expect(
      snap.edges.some((e) => e.from.startsWith("g0-") && e.to.startsWith("g4-")),
    ).toBe(true);
    expect(snap.edges.some((e) => e.from === "in2" && e.to.startsWith("g3-"))).toBe(
      true,
    );
    expect(snap.edges.some((e) => e.from === "in3" && e.to.startsWith("g3-"))).toBe(
      true,
    );
  });

  it("queues on a slow process station", () => {
    const flow = CreateFlow({
      seed: "queue",
      stageMeans: [2.2, 0.3, 0.3, 0.3, 0.3, 0.3],
      arrivalMean: 0.12,
      travelTime: 0.05,
      autoScale: false,
    });
    Run(flow, 2.5);
    const s1 = flow
      .Snapshot()
      .nodes.find((node) => node.kind === "station" && node.label === "1");
    expect((s1?.queueLength ?? 0) + (s1?.busy ? 1 : 0)).toBeGreaterThan(1);
  });

  it("completes parts to out", () => {
    const flow = CreateFlow({
      seed: "complete",
      stageMeans: [0.2, 0.2, 0.25, 0.3, 0.3, 0.35],
      arrivalMean: 0.28,
      travelTime: 0.08,
      autoScale: false,
    });
    Run(flow, 12);
    expect(flow.Snapshot().completed).toBeGreaterThan(0);
  });

  it("ScaleStage adds a parallel station", () => {
    const flow = CreateFlow({
      seed: "scale",
      stageMeans: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
      autoScale: false,
    });
    expect(flow.ScaleStage(3)).toBe(true);
    const s5 = flow
      .Snapshot()
      .nodes.filter((node) => node.kind === "station" && node.label === "5");
    expect(s5).toHaveLength(2);
  });

  it("auto-scales a pressurized group", () => {
    const flow = CreateFlow({
      seed: "autoscale",
      stageMeans: [0.2, 1.8, 0.25, 0.3, 0.3, 0.3],
      arrivalMean: 0.2,
      travelTime: 0.06,
      queueThreshold: 2,
      utilizationThreshold: 0.7,
      bottleneckHold: 0.55,
      scaleCooldown: 0.4,
      maxStationsPerStage: 3,
      autoScale: true,
    });
    Run(flow, 10);
    const s3 = flow
      .Snapshot()
      .nodes.filter((node) => node.kind === "station" && node.label === "3");
    expect(s3.length).toBeGreaterThan(1);
  });

  it("caps each station at 10 items", () => {
    const flow = CreateFlow({
      seed: "cap",
      stageMeans: [0.05, 8, 0.2, 0.2, 8, 0.2],
      arrivalMean: 0.05,
      travelTime: 0.04,
      autoScale: false,
    });
    Run(flow, 6);
    for (const node of flow.Snapshot().nodes) {
      if (node.kind !== "station") continue;
      expect(node.queueLength + (node.busy ? 1 : 0)).toBeLessThanOrEqual(10);
    }
  });
});
