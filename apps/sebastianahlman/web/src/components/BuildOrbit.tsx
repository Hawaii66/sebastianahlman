import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import "./build-orbit.css";

export type OrbitProject = {
  name: string;
  href: string;
  image?: string;
};

type Props = {
  portrait: string;
  portraitAlt: string;
  projects: OrbitProject[];
};

type FallingIcon = {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  life: number;
};

function GravityTrail({
  src,
  coreRef,
}: {
  src: string;
  coreRef: RefObject<HTMLDivElement | null>;
}) {
  const [pieces, setPieces] = useState<FallingIcon[]>([]);
  const piecesRef = useRef<FallingIcon[]>([]);
  const lastRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const nextId = useRef(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const overIcon = (x: number, y: number) => {
      const core = coreRef.current?.getBoundingClientRect();
      if (!core) return false;
      const cx = core.left + core.width / 2;
      const cy = core.top + core.height / 2;
      return Math.hypot(x - cx, y - cy) <= Math.min(core.width, core.height) / 2;
    };

    const onMove = (event: PointerEvent) => {
      if (!overIcon(event.clientX, event.clientY)) {
        lastRef.current = null;
        return;
      }
      const now = performance.now();
      const previous = lastRef.current;
      lastRef.current = { x: event.clientX, y: event.clientY, t: now };
      if (!previous) return;
      const dt = Math.max(8, now - previous.t);
      const dx = event.clientX - previous.x;
      const dy = event.clientY - previous.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 3) return;
      const speed = Math.min(520, (distance / dt) * 1000);
      piecesRef.current.push({
        id: nextId.current,
        x: event.clientX,
        y: event.clientY,
        vx: (dx / distance) * speed * 0.45,
        vy: (dy / distance) * speed * 0.45,
        size: 36 + Math.random() * 16,
        rotation: (Math.random() * 2 - 1) * 10,
        life: 1,
      });
      nextId.current += 1;
      if (piecesRef.current.length > 48) piecesRef.current.shift();
    };

    let frame = 0;
    let lastTime = 0;
    const tick = (time: number) => {
      const dt = lastTime === 0 ? 0.016 : Math.min(0.032, (time - lastTime) / 1000);
      lastTime = time;
      const gravity = 1600;
      const next: FallingIcon[] = [];
      for (const piece of piecesRef.current) {
        piece.vy += gravity * dt;
        piece.x += piece.vx * dt;
        piece.y += piece.vy * dt;
        piece.life -= dt / 1.35;
        const onScreen =
          piece.y < window.innerHeight + 120 &&
          piece.x > -140 &&
          piece.x < window.innerWidth + 140;
        if (piece.life > 0 && onScreen) next.push(piece);
      }
      const changed = next.length > 0 || piecesRef.current.length > 0;
      piecesRef.current = next;
      if (changed) setPieces(next.map((piece) => ({ ...piece })));
      frame = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, [coreRef]);

  return (
    <div className="gravity-trail" aria-hidden="true">
      {pieces.map((piece) => (
        <img
          key={piece.id}
          src={src}
          alt=""
          style={{
            left: piece.x,
            top: piece.y,
            width: piece.size,
            height: piece.size,
            opacity: Math.max(0, piece.life),
            transform: `translate(-50%, -50%) rotate(${piece.rotation}deg)`,
          }}
        />
      ))}
    </div>
  );
}

export default function BuildOrbit({ portrait, portraitAlt, projects }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [preview, setPreview] = useState<{
    src: string;
    alt: string;
    x: number;
    y: number;
  } | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const focused = useRef(0);
  const syncRef = useRef<() => void>(() => {});

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const inBadgeBand = (x: number, y: number) => {
      const orbit = root.getBoundingClientRect();
      const cx = orbit.left + orbit.width / 2;
      const cy = orbit.top + orbit.height / 2;
      const distance = Math.hypot(x - cx, y - cy);
      const core = root.querySelector(".orbit-core")?.getBoundingClientRect();
      const iconRadius = core ? Math.min(core.width, core.height) / 2 : 0;
      if (distance <= iconRadius) return false;

      let inner = Number.POSITIVE_INFINITY;
      let outer = 0;
      for (const aim of root.querySelectorAll<HTMLElement>(".orbit-aim")) {
        const box = aim.getBoundingClientRect();
        const centerDist = Math.hypot(
          box.left + box.width / 2 - cx,
          box.top + box.height / 2 - cy,
        );
        const thickness = aim.offsetHeight / 2;
        inner = Math.min(inner, centerDist - thickness);
        outer = Math.max(outer, centerDist + thickness);
      }
      if (!Number.isFinite(inner)) return false;
      return distance >= inner - 6 && distance <= outer + 4;
    };

    const sync = () => {
      const pointing = pointer.current
        ? inBadgeBand(pointer.current.x, pointer.current.y)
        : false;
      setPaused(pointing || focused.current > 0);
    };
    syncRef.current = sync;

    const onMove = (event: PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY };
      sync();
    };
    const onLeave = (event: PointerEvent) => {
      if (event.relatedTarget) return;
      pointer.current = null;
      sync();
    };

    window.addEventListener("pointermove", onMove);
    document.addEventListener("pointerout", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onLeave);
    };
  }, []);

  const placePreview = (project: OrbitProject, x: number, y: number) => {
    if (!project.image) {
      setPreview(null);
      return;
    }
    const width = Math.min(256, window.innerWidth * 0.68);
    const left = x + 18 + width > window.innerWidth ? x - width - 18 : x + 18;
    setPreview({
      src: project.image,
      alt: project.name,
      x: Math.max(8, left),
      y: Math.min(y + 18, window.innerHeight - 180),
    });
  };

  return (
    <div ref={rootRef} className={paused ? "orbit is-paused" : "orbit"}>
      <div className="orbit-core" ref={coreRef}>
        <img className="orbit-portrait" src={portrait} alt={portraitAlt} />
      </div>
      <GravityTrail src={portrait} coreRef={coreRef} />
      <div className="orbit-spin">
        {projects.map((project, index) => (
          <a
            key={project.href}
            className="orbit-badge"
            href={project.href}
            rel="noreferrer"
            style={
              {
                "--i": index,
                "--count": projects.length,
              } as CSSProperties
            }
            onPointerEnter={(event) => placePreview(project, event.clientX, event.clientY)}
            onPointerMove={(event) => placePreview(project, event.clientX, event.clientY)}
            onPointerLeave={() => setPreview(null)}
            onFocus={(event) => {
              focused.current += 1;
              const box = event.currentTarget.getBoundingClientRect();
              setPaused(true);
              placePreview(project, box.right, box.top);
            }}
            onBlur={() => {
              focused.current = Math.max(0, focused.current - 1);
              setPreview(null);
              syncRef.current();
            }}
          >
            <span className="orbit-aim">{project.name}</span>
          </a>
        ))}
      </div>
      {preview ? (
        <div className="orbit-preview" style={{ left: preview.x, top: preview.y }}>
          <img src={preview.src} alt="" />
        </div>
      ) : null}
    </div>
  );
}
