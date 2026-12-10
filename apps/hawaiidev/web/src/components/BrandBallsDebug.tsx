import {
  type BallAnimation,
  type BallColor,
  type BallRun,
  type ImageBuffer,
  MaxBalls,
  StartBalls,
} from "@sebastianahlman/verlet";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BrandBallsFileName,
  DownloadBrandBalls,
} from "../lib/brand-balls-format";

const Accent = { r: 255, g: 177, b: 74 };
const Background = { r: 20, g: 20, b: 20 };

type Config = {
  text: string;
  /** Sim height (shorter side when aspect > 1). */
  size: number;
  radius: number;
  aspect: number;
  /** Vertical text shift as a fraction of height. Positive moves down. */
  textY: number;
  seed: string;
  stepsPerFrame: number;
};

const Defaults: Config = {
  text: "hawaiidev",
  size: 80,
  radius: 1.2,
  aspect: 2.55,
  textY: 0.18,
  seed: "hawaiidev",
  stepsPerFrame: 8,
};

function Bounds(size: number, aspect: number) {
  const height = Math.max(1, size);
  const width = Math.max(1, height * Math.max(0.5, aspect));
  return { width, height };
}

function BrandMark(
  text: string,
  aspect: number,
  textY = 0,
  shortSide = 320,
): ImageBuffer {
  const { width, height } = Bounds(shortSide, aspect);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Could not draw brand mark");
  }

  const label = text.trim() || " ";
  context.fillStyle = `rgb(${Background.r}, ${Background.g}, ${Background.b})`;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = `rgb(${Accent.r}, ${Accent.g}, ${Accent.b})`;
  context.textAlign = "center";
  context.textBaseline = "middle";

  let fontSize = Math.floor(canvas.height * 0.55);
  context.font = `700 ${fontSize}px "Space Grotesk", sans-serif`;
  while (
    context.measureText(label).width > canvas.width * 0.9 &&
    fontSize > 10
  ) {
    fontSize -= 1;
    context.font = `700 ${fontSize}px "Space Grotesk", sans-serif`;
  }
  const offsetY = canvas.height * Math.max(-0.45, Math.min(0.45, textY));
  context.fillText(
    label,
    canvas.width / 2,
    canvas.height / 2 + fontSize * 0.04 + offsetY,
  );

  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  return { width: canvas.width, height: canvas.height, data: image.data };
}

function Draw(
  context: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  simW: number,
  simH: number,
  radius: number,
  positions: Float32Array,
  count: number,
  colors: BallColor[] | null,
) {
  const width = canvas.width;
  const height = canvas.height;
  context.clearRect(0, 0, width, height);
  context.fillStyle = "#0c0c0c";
  context.fillRect(0, 0, width, height);

  const boxAspect = simW / Math.max(simH, 1e-6);
  let boxW = Math.min(width * 0.92, height * 0.78 * boxAspect);
  let boxH = boxW / boxAspect;
  if (boxH > height * 0.78) {
    boxH = height * 0.78;
    boxW = boxH * boxAspect;
  }
  const originX = (width - boxW) / 2;
  const originY = (height - boxH) / 2;
  const scale = Math.min(boxW / Math.max(simW, 1), boxH / Math.max(simH, 1));
  const drawRadius = Math.max(0.45, radius * scale);

  context.strokeStyle = "#3a3a3a";
  context.lineWidth = Math.max(1, scale * 0.35);
  context.strokeRect(originX, originY, boxW, boxH);

  const balls = Math.min(count, Math.floor(positions.length / 2));
  for (let i = 0; i < balls; i++) {
    const x = positions[i * 2] ?? 0;
    const y = positions[i * 2 + 1] ?? 0;
    const color = colors?.[i];
    context.fillStyle = color
      ? `rgba(${color.r}, ${color.g}, ${color.b}, ${(color.a / 255).toFixed(3)})`
      : `rgb(${Accent.r}, ${Accent.g}, ${Accent.b})`;
    context.beginPath();
    context.arc(
      originX + x * scale,
      originY + (simH - y) * scale,
      drawRadius,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
}

export default function BrandBallsDebug() {
  const mountRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLCanvasElement>(null);
  const statusRef = useRef<HTMLStrongElement>(null);
  const statsRef = useRef<HTMLStrongElement>(null);
  const [draft, setDraft] = useState<Config>(Defaults);
  const [active, setActive] = useState<Config>(Defaults);
  const [runId, setRunId] = useState(0);
  const [saved, setSaved] = useState<BallAnimation | null>(null);
  const [saving, setSaving] = useState(false);

  const draftBounds = useMemo(
    () => Bounds(draft.size, draft.aspect),
    [draft.size, draft.aspect],
  );
  const estimated = useMemo(
    () => MaxBalls(draftBounds.width, draftBounds.height, draft.radius),
    [draftBounds, draft.radius],
  );

  const setStatus = (text: string) => {
    if (statusRef.current) statusRef.current.textContent = text;
  };
  const setStats = (text: string) => {
    if (statsRef.current) statsRef.current.textContent = text;
  };

  useEffect(() => {
    const mark = markRef.current;
    if (!mark) return;
    const image = BrandMark(draft.text, draft.aspect, draft.textY, 160);
    mark.width = image.width;
    mark.height = image.height;
    const context = mark.getContext("2d");
    if (!context) return;
    context.putImageData(
      new ImageData(image.data, image.width, image.height),
      0,
      0,
    );
  }, [draft.text, draft.aspect, draft.textY]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const canvas = document.createElement("canvas");
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    mount.appendChild(canvas);
    const context = canvas.getContext("2d");
    if (!context) {
      canvas.remove();
      return;
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(mount.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(mount.clientHeight * dpr));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    setSaved(null);
    const bounds = Bounds(active.size, active.aspect);
    const image = BrandMark(active.text, active.aspect, active.textY, 320);
    const run: BallRun = StartBalls(image, {
      width: bounds.width,
      height: bounds.height,
      radius: active.radius,
      seed: active.seed,
    });
    let animation: BallAnimation | null = null;
    let frameIndex = 0;
    let frameAcc = 0;
    let last = performance.now();
    let started = last;
    let alive = true;
    let raf = 0;
    const frameDuration = 1 / 30;
    const max = MaxBalls(bounds.width, bounds.height, active.radius);
    setStatus("Filling");
    setStats(`0 / ${max}`);

    const tick = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (!animation) {
        run.Step(active.stepsPerFrame);
        const positions = run.Positions();
        const count = positions.length / 2;
        Draw(
          context,
          canvas,
          run.width,
          run.height,
          run.radius,
          positions,
          count,
          null,
        );
        const elapsed = ((now - started) / 1000).toFixed(1);
        setStatus("Filling");
        setStats(`${count} / ${max} · ${elapsed}s`);
        if (run.Done()) {
          animation = run.Result();
          frameIndex = 0;
          frameAcc = 0;
          setSaved(animation);
          setStatus("Playing");
          setStats(
            `${animation.colors.length} balls · ${animation.frames.length} frames · ${elapsed}s`,
          );
        }
      } else {
        const total = animation.frames.length;
        const end = Math.max(0, total - 1);
        if (frameIndex < end) {
          frameAcc += dt;
          while (frameAcc >= frameDuration && frameIndex < end) {
            frameAcc -= frameDuration;
            frameIndex += 1;
          }
        }
        const frame = animation.frames[Math.min(frameIndex, end)];
        if (frame) {
          Draw(
            context,
            canvas,
            animation.width,
            animation.height,
            animation.radius,
            frame.positions,
            frame.count,
            animation.colors,
          );
          setStatus(frameIndex >= end ? "Settled" : "Playing");
          setStats(
            `frame ${frameIndex + 1} / ${total} · ${animation.colors.length} balls`,
          );
        }
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.remove();
    };
  }, [active, runId]);

  const apply = () => {
    setActive({
      text: draft.text,
      size: Math.max(20, Math.min(200, Number(draft.size) || Defaults.size)),
      radius: Math.max(
        0.25,
        Math.min(8, Number(draft.radius) || Defaults.radius),
      ),
      aspect: Math.max(
        0.5,
        Math.min(6, Number(draft.aspect) || Defaults.aspect),
      ),
      textY: Math.max(
        -0.45,
        Math.min(0.45, Number(draft.textY) || 0),
      ),
      seed: draft.seed || Defaults.seed,
      stepsPerFrame: Math.max(
        1,
        Math.min(64, Math.floor(Number(draft.stepsPerFrame) || 8)),
      ),
    });
    setRunId((value) => value + 1);
  };

  const saveRun = () => {
    if (!saved || saving) return;
    setSaving(true);
    void DownloadBrandBalls({ ...saved, frameRate: 30 })
      .then(() => {
        setStatus(`Saved ${BrandBallsFileName}`);
      })
      .catch(() => {
        setStatus("Save failed");
      })
      .finally(() => {
        setSaving(false);
      });
  };

  return (
    <div className="balls-debug">
      <aside className="balls-debug-panel">
        <p className="balls-debug-kicker">/debug/balls</p>
        <h1>Brand balls</h1>
        <p className="balls-debug-note">
          Live fill in a rectangular world matching box aspect. Size is the
          short side (height); width = size × aspect. Save downloads{" "}
          {BrandBallsFileName} — put it in <code>public/balls/</code> for the
          site.
        </p>

        <label>
          Text
          <input
            type="text"
            value={draft.text}
            onChange={(event) =>
              setDraft((prev) => ({ ...prev, text: event.target.value }))
            }
          />
        </label>

        <label>
          Size (height)
          <input
            type="number"
            min={20}
            max={200}
            step={1}
            value={draft.size}
            onChange={(event) =>
              setDraft((prev) => ({
                ...prev,
                size: Number(event.target.value),
              }))
            }
          />
        </label>

        <label>
          Radius
          <input
            type="number"
            min={0.25}
            max={8}
            step={0.05}
            value={draft.radius}
            onChange={(event) =>
              setDraft((prev) => ({
                ...prev,
                radius: Number(event.target.value),
              }))
            }
          />
        </label>

        <label>
          Box aspect
          <input
            type="number"
            min={0.5}
            max={6}
            step={0.05}
            value={draft.aspect}
            onChange={(event) =>
              setDraft((prev) => ({
                ...prev,
                aspect: Number(event.target.value),
              }))
            }
          />
        </label>

        <label>
          Text Y (↓ positive)
          <input
            type="number"
            min={-0.45}
            max={0.45}
            step={0.01}
            value={draft.textY}
            onChange={(event) =>
              setDraft((prev) => ({
                ...prev,
                textY: Number(event.target.value),
              }))
            }
          />
        </label>

        <label>
          Seed
          <input
            type="text"
            value={draft.seed}
            onChange={(event) =>
              setDraft((prev) => ({ ...prev, seed: event.target.value }))
            }
          />
        </label>

        <label>
          Steps / frame
          <input
            type="number"
            min={1}
            max={64}
            step={1}
            value={draft.stepsPerFrame}
            onChange={(event) =>
              setDraft((prev) => ({
                ...prev,
                stepsPerFrame: Number(event.target.value),
              }))
            }
          />
        </label>

        <div className="balls-debug-estimate">
          World {draftBounds.width.toFixed(0)}×{draftBounds.height.toFixed(0)} ·
          est. max balls: <strong>{estimated}</strong>
        </div>

        <div className="balls-debug-mark-wrap">
          <span>Mark preview</span>
          <canvas ref={markRef} className="balls-debug-mark" />
        </div>

        <div className="balls-debug-actions">
          <button type="button" onClick={apply}>
            Run
          </button>
          <button
            type="button"
            className="balls-debug-secondary"
            onClick={() => setRunId((value) => value + 1)}
          >
            Restart
          </button>
        </div>
        <div className="balls-debug-actions">
          <button
            type="button"
            className="balls-debug-secondary"
            disabled={!saved || saving}
            onClick={saveRun}
          >
            {saving ? "Saving…" : "Save run file"}
          </button>
        </div>

        <div className="balls-debug-status">
          <div>
            <span>Status</span>
            <strong ref={statusRef}>Idle</strong>
          </div>
          <div>
            <span>Stats</span>
            <strong ref={statsRef}>—</strong>
          </div>
        </div>
      </aside>
      <div ref={mountRef} className="balls-debug-stage" />
    </div>
  );
}
