import type { BallAnimation, BallColor } from "@sebastianahlman/verlet";
import { useEffect, useRef } from "react";
import { LoadBrandBalls } from "../lib/brand-balls-format";

const Accent = { r: 255, g: 177, b: 74 };
const FrameFill = "#000000";

function Draw(
  context: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  simW: number,
  simH: number,
  radius: number,
  positions: Float32Array,
  count: number,
  colors: BallColor[],
) {
  const width = canvas.width;
  const height = canvas.height;
  context.clearRect(0, 0, width, height);
  context.fillStyle = FrameFill;
  context.fillRect(0, 0, width, height);

  const scale = Math.min(width / Math.max(simW, 1), height / Math.max(simH, 1));
  const drawRadius = Math.max(0.45, radius * scale);

  const balls = Math.min(count, Math.floor(positions.length / 2));
  for (let i = 0; i < balls; i++) {
    const x = positions[i * 2] ?? 0;
    const y = positions[i * 2 + 1] ?? 0;
    const color = colors[i];
    context.fillStyle = color
      ? `rgba(${color.r}, ${color.g}, ${color.b}, ${(color.a / 255).toFixed(3)})`
      : `rgb(${Accent.r}, ${Accent.g}, ${Accent.b})`;
    context.beginPath();
    context.arc(x * scale, (simH - y) * scale, drawRadius, 0, Math.PI * 2);
    context.fill();
  }
}

type BrandBallsProps = {
  src?: string;
};

export default function BrandBalls({ src }: BrandBallsProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rerunRef = useRef<HTMLButtonElement>(null);
  const restartRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    const rerun = rerunRef.current;
    if (!mount || !frame || !canvas || !rerun) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const setRerunVisible = (visible: boolean) => {
      rerun.hidden = !visible;
      rerun.setAttribute("aria-hidden", visible ? "false" : "true");
    };
    setRerunVisible(false);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(frame.clientWidth * dpr));
      const height = Math.max(1, Math.floor(frame.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(frame);
    resize();

    let animation: BallAnimation | null = null;
    let frameIndex = 0;
    let frameAcc = 0;
    let last = performance.now();
    let alive = true;
    let playing = false;
    let raf = 0;
    let frameDuration = 1 / 30;

    const restart = () => {
      frameIndex = 0;
      frameAcc = 0;
      last = performance.now();
      setRerunVisible(false);
    };
    restartRef.current = restart;

    void LoadBrandBalls(src)
      .then((payload) => {
        if (!alive) return;
        animation = payload;
        frame.style.aspectRatio = `${payload.width} / ${payload.height}`;
        frameDuration = 1 / Math.max(1, payload.frameRate || 30);
        restart();
        resize();
      })
      .catch((error) => {
        console.error("Brand balls failed to load", error);
      });

    const stopLoop = () => {
      if (!raf) return;
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const tick = (now: number) => {
      if (!alive || !playing) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (animation) {
        const total = animation.frames.length;
        const end = total - 1;
        if (total > 0) {
          if (frameIndex < end) {
            frameAcc += dt;
            while (frameAcc >= frameDuration && frameIndex < end) {
              frameAcc -= frameDuration;
              frameIndex += 1;
            }
          }
          if (frameIndex >= end) {
            setRerunVisible(true);
          }
          const frameData = animation.frames[Math.min(frameIndex, end)];
          if (frameData) {
            Draw(
              context,
              canvas,
              animation.width,
              animation.height,
              animation.radius,
              frameData.positions,
              frameData.count,
              animation.colors,
            );
          }
        }
      }

      raf = requestAnimationFrame(tick);
    };

    const setPlaying = (next: boolean) => {
      if (playing === next) return;
      playing = next;
      if (!playing) {
        stopLoop();
        return;
      }
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const host = mount.closest(".snap-panel") ?? mount;
    const visibility = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setPlaying(
          Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.55),
        );
      },
      { threshold: [0, 0.55, 1] },
    );
    visibility.observe(host);

    return () => {
      alive = false;
      playing = false;
      restartRef.current = null;
      stopLoop();
      visibility.disconnect();
      observer.disconnect();
    };
  }, [src]);

  return (
    <div ref={mountRef} className="balls-stage">
      <div className="balls-stack">
        <div ref={frameRef} className="balls-frame">
          <canvas ref={canvasRef} className="balls-canvas" />
        </div>
        <button
          ref={rerunRef}
          type="button"
          className="balls-rerun"
          aria-label="Rerun animation"
          hidden
          onClick={() => restartRef.current?.()}
        >
          <svg
            viewBox="0 0 24 24"
            width="18"
            height="18"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 12a9 9 0 1 1-2.6-6.3" />
            <path d="M21 3v6h-6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
