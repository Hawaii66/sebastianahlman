import {
  type BallAnimation,
  type BallColor,
  type BallRun,
  type ImageBuffer,
  MaxBalls,
  StartBalls,
} from "@sebastianahlman/verlet";
import { useEffect, useRef, useState } from "react";

function Pattern(): ImageBuffer {
  const width = 100;
  const height = 100;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const nx = x / (width - 1) - 0.5;
      const ny = y / (height - 1) - 0.5;
      const disk = nx * nx + ny * ny < 0.12;
      data[i] = disk ? 232 : Math.floor((x / width) * 70 + 20);
      data[i + 1] = disk ? 112 : Math.floor((y / height) * 60 + 24);
      data[i + 2] = disk ? 64 : 110;
      data[i + 3] = 255;
    }
  }
  return { width, height, data };
}

async function Decode(file: File): Promise<ImageBuffer> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Could not read image");
  }
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  return { width: image.width, height: image.height, data: image.data };
}

function Draw(
  context: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  size: number,
  radius: number,
  positions: Float32Array,
  count: number,
  colors: BallColor[] | null,
) {
  const width = canvas.width;
  const height = canvas.height;
  context.clearRect(0, 0, width, height);
  context.fillStyle = "#141414";
  context.fillRect(0, 0, width, height);
  const scale = (Math.min(width, height) * 0.86) / Math.max(size, 1);
  const originX = (width - size * scale) / 2;
  const originY = (height - size * scale) / 2;
  context.strokeStyle = "#3c3c3c";
  context.lineWidth = Math.max(1, scale * 0.35);
  context.strokeRect(originX, originY, size * scale, size * scale);
  const drawRadius = Math.max(0.5, radius * scale);
  const balls = Math.min(count, Math.floor(positions.length / 2));
  for (let i = 0; i < balls; i++) {
    const x = positions[i * 2] ?? 0;
    const y = positions[i * 2 + 1] ?? 0;
    const color = colors?.[i];
    context.fillStyle = color
      ? `rgba(${color.r}, ${color.g}, ${color.b}, ${(color.a / 255).toFixed(3)})`
      : "#8d8d8d";
    context.beginPath();
    context.arc(
      originX + x * scale,
      originY + (size - y) * scale,
      drawRadius,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
}

export default function BallsScene() {
  const mountRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const frameRef = useRef<HTMLSpanElement>(null);
  const [image, setImage] = useState(Pattern);
  const [restart, setRestart] = useState(0);
  const [skipFill, setSkipFill] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    void restart;
    const mount = mountRef.current;
    if (!mount) {
      return;
    }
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

    let run: BallRun | null = null;
    let worker: Worker | null = null;
    let animation: BallAnimation | null = null;
    let frameIndex = 0;
    let frameAcc = 0;
    let last = performance.now();
    let alive = true;
    let raf = 0;
    // Match the recording rate so every captured frame is shown once.
    const frameDuration = 1 / 30;

    const setStatus = (text: string) => {
      if (statusRef.current) {
        statusRef.current.textContent = text;
      }
    };
    const setFrame = (text: string) => {
      if (frameRef.current) {
        frameRef.current.textContent = text;
      }
    };

    if (skipFill) {
      setStatus("Computing");
      setFrame("—");
      Draw(context, canvas, 100, 1.25, new Float32Array(0), 0, null);
      worker = new Worker(new URL("./balls.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.onmessage = (event: MessageEvent<BallAnimation>) => {
        if (!alive) {
          return;
        }
        animation = event.data;
        frameIndex = 0;
        frameAcc = 0;
        setStatus("Playing");
      };
      worker.onerror = () => {
        if (!alive) {
          return;
        }
        setStatus("Failed");
        setError("Could not compute balls");
      };
      worker.postMessage({ image });
    } else {
      run = StartBalls(image);
    }

    const tick = (now: number) => {
      if (!alive) {
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!animation) {
        if (run) {
          run.Step(4);
          const positions = run.Positions();
          const count = positions.length / 2;
          const max = MaxBalls(run.size, run.radius);
          Draw(context, canvas, run.size, run.radius, positions, count, null);
          setStatus(`Filling ${count} / ${max}`);
          setFrame("—");
          if (run.Done()) {
            animation = run.Result();
            frameIndex = 0;
            frameAcc = 0;
            setStatus("Playing");
          }
        } else {
          Draw(context, canvas, 100, 1.25, new Float32Array(0), 0, null);
          setStatus("Computing");
          setFrame("—");
        }
      } else {
        const total = animation.frames.length;
        if (total > 0) {
          frameAcc += dt;
          while (frameAcc >= frameDuration) {
            frameAcc -= frameDuration;
            frameIndex = (frameIndex + 1) % total;
          }
          const frame = animation.frames[frameIndex];
          if (frame) {
            Draw(
              context,
              canvas,
              animation.size,
              animation.radius,
              frame.positions,
              frame.count,
              animation.colors,
            );
            setFrame(`${frameIndex + 1} / ${total}`);
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      worker?.terminate();
      observer.disconnect();
      canvas.remove();
    };
  }, [image, restart, skipFill]);

  return (
    <div ref={mountRef} style={stageStyle}>
      <form onSubmit={(event) => event.preventDefault()} style={panelStyle}>
        <div style={statusRowStyle}>
          <span style={sectionStyle}>Balls</span>
          <span ref={statusRef}>Filling</span>
        </div>
        <div style={statusRowStyle}>
          <span style={sectionStyle}>Frame</span>
          <span ref={frameRef}>—</span>
        </div>
        <label style={checkStyle}>
          <input
            type="checkbox"
            checked={skipFill}
            onChange={(event) => setSkipFill(event.target.checked)}
          />
          Colors only
        </label>
        <button
          type="button"
          onClick={() => setRestart((value) => value + 1)}
          style={buttonStyle}
        >
          Restart
        </button>
        <label style={fieldStyle}>
          Image
          <input
            type="file"
            accept="image/*"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) {
                return;
              }
              void Decode(file)
                .then((next) => {
                  setError("");
                  setImage(next);
                })
                .catch(() => {
                  setError("Could not read image");
                });
            }}
            style={controlStyle}
          />
        </label>
        {error ? <span>{error}</span> : null}
      </form>
    </div>
  );
}

const stageStyle = {
  position: "fixed",
  inset: 0,
  background: "#141414",
} as const;

const panelStyle = {
  position: "absolute",
  top: 16,
  left: 16,
  zIndex: 1,
  display: "flex",
  flexDirection: "column",
  gap: 10,
  width: 240,
  maxWidth: "calc(100vw - 32px)",
  boxSizing: "border-box",
  padding: 12,
  background: "rgba(0, 0, 0, 0.72)",
  color: "#ffffff",
  borderRadius: 8,
  font: "13px/1.2 system-ui, sans-serif",
} as const;

const statusRowStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 8,
  font: "12px/1.2 system-ui, sans-serif",
  letterSpacing: "0.04em",
  textTransform: "uppercase",
} as const;

const sectionStyle = {
  color: "#bdbdbd",
} as const;

const fieldStyle = {
  display: "flex",
  flexDirection: "column",
  gap: 4,
} as const;

const checkStyle = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  font: "12px/1.2 system-ui, sans-serif",
  letterSpacing: "0.04em",
  textTransform: "uppercase",
  cursor: "pointer",
} as const;

const controlStyle = {
  background: "#1a1a1a",
  color: "#ffffff",
  border: "1px solid #444444",
  borderRadius: 4,
  padding: "6px 8px",
  font: "inherit",
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box",
} as const;

const buttonStyle = {
  background: "#1a1a1a",
  color: "#ffffff",
  border: "1px solid #444444",
  borderRadius: 4,
  padding: "8px 10px",
  font: "inherit",
  cursor: "pointer",
} as const;
