import {
  CreateFlow,
  type FlowJob,
  type FlowNode,
  type FlowSnapshot,
  type FlowSystem,
} from "@sebastianahlman/flow";
import { useEffect, useRef } from "react";

const Bg = "#0c0c0c";
const EdgeStroke = "rgba(242, 242, 242, 0.1)";
const NodeStroke = "#3a3a3a";
const SourceFill = "#1f1f1f";
const SinkFill = "#1a1a1a";
const Accent = "#ffb14a";
const Heat = "255, 177, 74";
const PartColor = "255 177 74";

type Point = { x: number; y: number };

type TrailPoint = { x: number; y: number; age: number; color: string };

type LayoutNode = Point & {
  id: string;
  targetX: number;
  targetY: number;
};

function PrefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function NodeTarget(
  node: FlowNode,
  width: number,
  height: number,
  maxRank: number,
): Point {
  const ranks = Math.max(2, maxRank + 1);
  const padX = width * 0.05;
  const padY = height * 0.14;
  const spanX = width - padX * 2;
  const spanY = height - padY * 2;
  const x = padX + (node.rank / Math.max(1, ranks - 1)) * spanX;

  // Inputs share the far-left column, stacked top → bottom.
  if (node.kind === "source" && node.rank === 0) {
    const slots = Math.max(1, node.slotCount);
    const y = padY + (spanY * (node.slot + 0.5)) / slots;
    return { x, y };
  }

  const bandCenter =
    node.kind === "sink" ? 0.5 : node.band === 0 ? 0.3 : 0.7;
  const slots = Math.max(1, node.slotCount);
  const slotSpread = Math.min(spanY * 0.09, height * 0.05);
  const y =
    padY +
    spanY * bandCenter +
    (node.slot - (slots - 1) / 2) * slotSpread;
  return { x, y };
}

function Lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function EdgePoint(from: Point, to: Point, t: number): Point {
  const mx = (from.x + to.x) / 2;
  const c1 = { x: Lerp(from.x, mx, 0.65), y: from.y };
  const c2 = { x: Lerp(to.x, mx, 0.65), y: to.y };
  const u = 1 - t;
  return {
    x:
      u * u * u * from.x +
      3 * u * u * t * c1.x +
      3 * u * t * t * c2.x +
      t * t * t * to.x,
    y:
      u * u * u * from.y +
      3 * u * u * t * c1.y +
      3 * u * t * t * c2.y +
      t * t * t * to.y,
  };
}

function DrawEdge(
  context: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  stroke: string,
  lineWidth: number,
) {
  const mx = (from.x + to.x) / 2;
  context.beginPath();
  context.strokeStyle = stroke;
  context.lineWidth = lineWidth;
  context.moveTo(from.x, from.y);
  context.bezierCurveTo(
    Lerp(from.x, mx, 0.65),
    from.y,
    Lerp(to.x, mx, 0.65),
    to.y,
    to.x,
    to.y,
  );
  context.stroke();
}

function DrawPart(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  shape: number,
) {
  context.fillStyle = `rgb(${PartColor})`;
  context.beginPath();
  const kind = shape % 3;
  if (kind === 0) {
    // IN1 lineage
    context.arc(x, y, size, 0, Math.PI * 2);
  } else if (kind === 1) {
    // IN2
    context.rect(x - size, y - size, size * 2, size * 2);
  } else {
    // IN3
    context.moveTo(x, y - size);
    context.lineTo(x + size, y + size);
    context.lineTo(x - size, y + size);
    context.closePath();
  }
  context.fill();
}

function DrawProgressRing(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  progress: number,
) {
  const amount = Math.min(1, Math.max(0, progress));
  const track = radius + 3;
  context.beginPath();
  context.strokeStyle = "rgba(255, 177, 74, 0.16)";
  context.lineWidth = 2.4;
  context.lineCap = "round";
  context.arc(x, y, track, 0, Math.PI * 2);
  context.stroke();
  if (amount <= 0) return;
  context.beginPath();
  context.strokeStyle = Accent;
  context.lineWidth = 2.4;
  context.lineCap = "round";
  context.arc(
    x,
    y,
    track,
    -Math.PI / 2,
    -Math.PI / 2 + amount * Math.PI * 2,
    false,
  );
  context.stroke();
}

function JobPoint(
  job: FlowJob,
  layout: Map<string, LayoutNode>,
): Point | null {
  if (job.phase === "travel") {
    const from = layout.get(job.fromId);
    const to = layout.get(job.toId);
    if (!from || !to) return null;
    return EdgePoint(from, to, Math.min(1, Math.max(0, job.progress)));
  }

  const stationId = job.stationId ?? job.toId;
  const node = layout.get(stationId);
  if (!node) return null;

  if (job.phase === "queued") {
    // One horizontal row per shape, expanding left from the node.
    const row = job.shape % 3;
    const col = job.queueIndex;
    return {
      x: node.x - 14 - col * 9,
      y: node.y + (row - 1) * 9,
    };
  }

  return null;
}

function SyncLayout(
  layout: Map<string, LayoutNode>,
  snapshot: FlowSnapshot,
  width: number,
  height: number,
  dt: number,
) {
  const seen = new Set<string>();
  for (const node of snapshot.nodes) {
    seen.add(node.id);
    const target = NodeTarget(node, width, height, snapshot.maxRank);
    const existing = layout.get(node.id);
    if (!existing) {
      layout.set(node.id, {
        id: node.id,
        x: target.x,
        y: target.y,
        targetX: target.x,
        targetY: target.y,
      });
      continue;
    }
    existing.targetX = target.x;
    existing.targetY = target.y;
    const settle = 1 - Math.exp(-dt * 5.5);
    existing.x = Lerp(existing.x, existing.targetX, settle);
    existing.y = Lerp(existing.y, existing.targetY, settle);
  }
  for (const id of layout.keys()) {
    if (!seen.has(id)) layout.delete(id);
  }
}

function DrawScene(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  snapshot: FlowSnapshot,
  layout: Map<string, LayoutNode>,
  trails: TrailPoint[],
) {
  context.clearRect(0, 0, width, height);
  context.fillStyle = Bg;
  context.fillRect(0, 0, width, height);

  for (const edge of snapshot.edges) {
    const from = layout.get(edge.from);
    const to = layout.get(edge.to);
    if (!from || !to) continue;
    const fromNode = snapshot.nodes.find((node) => node.id === edge.from);
    const toNode = snapshot.nodes.find((node) => node.id === edge.to);
    const heat = Math.min(
      1,
      ((fromNode?.queueLength ?? 0) + (toNode?.queueLength ?? 0)) / 10,
    );
    const alpha = 0.08 + heat * 0.12;
    DrawEdge(
      context,
      from,
      to,
      heat > 0.05 ? `rgba(${Heat}, ${alpha.toFixed(3)})` : EdgeStroke,
      1 + heat,
    );
  }

  for (const trail of trails) {
    const alpha = Math.max(0, 1 - trail.age / 0.45);
    if (alpha <= 0) continue;
    context.fillStyle = `rgb(${PartColor} / ${alpha.toFixed(3)})`;
    context.beginPath();
    context.arc(trail.x, trail.y, 1.7, 0, Math.PI * 2);
    context.fill();
  }

  for (const node of snapshot.nodes) {
    const pos = layout.get(node.id);
    if (!pos) continue;
    const radius = node.kind === "station" ? 9 : 10;
    const queueHeat = Math.min(1, node.queueLength / 8);

    if (queueHeat > 0.05) {
      const glow = 0.03 + queueHeat * 0.1;
      const gradient = context.createRadialGradient(
        pos.x,
        pos.y,
        radius * 0.5,
        pos.x,
        pos.y,
        radius * 2.2,
      );
      gradient.addColorStop(0, `rgba(${Heat}, ${glow.toFixed(3)})`);
      gradient.addColorStop(1, "rgba(255, 177, 74, 0)");
      context.fillStyle = gradient;
      context.beginPath();
      context.arc(pos.x, pos.y, radius * 2.2, 0, Math.PI * 2);
      context.fill();
    }

    if (
      snapshot.lastScale &&
      snapshot.lastScale.stationId === node.id &&
      snapshot.scaleFlash > 0
    ) {
      const flash = snapshot.scaleFlash;
      context.beginPath();
      context.strokeStyle = `rgba(255, 177, 74, ${(0.12 + flash * 0.55).toFixed(3)})`;
      context.lineWidth = 1.5;
      context.arc(pos.x, pos.y, radius + 8 + (1 - flash) * 12, 0, Math.PI * 2);
      context.stroke();
    }

    if (node.kind === "station") {
      DrawProgressRing(context, pos.x, pos.y, radius, node.processProgress);
    }

    context.beginPath();
    context.fillStyle =
      node.kind === "source"
        ? SourceFill
        : node.kind === "sink"
          ? SinkFill
          : Accent;
    context.strokeStyle =
      node.kind === "station" ? "rgba(255, 177, 74, 0.3)" : NodeStroke;
    context.lineWidth = 1;
    context.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  }

  for (const job of snapshot.jobs) {
    const point = JobPoint(job, layout);
    if (!point) continue;
    DrawPart(context, point.x, point.y, 3.1, job.shape);
  }

}

export default function FlowScene() {
  const mountRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    const canvas = canvasRef.current;
    if (!mount || !canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const reduced = PrefersReducedMotion();
    const flow: FlowSystem = CreateFlow({ seed: "hawaiidev-flow" });
    const layout = new Map<string, LayoutNode>();
    const trails: TrailPoint[] = [];

    let alive = true;
    let raf = 0;
    let last = performance.now();
    let width = 1;
    let height = 1;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, mount.clientWidth);
      height = Math.max(1, mount.clientHeight);
      const nextW = Math.max(1, Math.floor(width * dpr));
      const nextH = Math.max(1, Math.floor(height * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    const tick = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      flow.Step(reduced ? dt * 0.15 : dt);

      const snapshot = flow.Snapshot();
      SyncLayout(layout, snapshot, width, height, dt);

      for (const job of snapshot.jobs) {
        if (job.phase !== "travel") continue;
        const point = JobPoint(job, layout);
        if (!point) continue;
        trails.push({
          x: point.x,
          y: point.y,
          age: 0,
          color: PartColor,
        });
      }

      for (let i = trails.length - 1; i >= 0; i -= 1) {
        const trail = trails[i];
        if (!trail) continue;
        trail.age += dt;
        if (trail.age > 0.45) trails.splice(i, 1);
      }
      if (trails.length > 360) trails.splice(0, trails.length - 360);

      DrawScene(context, width, height, snapshot, layout, trails);
      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);

    return () => {
      alive = false;
      window.cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="flow-stage" ref={mountRef}>
      <canvas className="flow-canvas" ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
