import {
  ApplySteering,
  BoidsConfigs,
  CreateFlock,
  DefaultCycle,
  type Flock,
  FlockAlign,
  FlockPhase,
  ModulateSteering,
  type Rule,
  type Size,
  type SteeringConfig,
  SteeringFactor,
  StepFlock,
} from "@sebastianahlman/boids";
import { useEffect, useRef, useState } from "react";
import {
  AmbientLight,
  BoxGeometry,
  ConeGeometry,
  DirectionalLight,
  DynamicDrawUsage,
  EdgesGeometry,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  MeshLambertMaterial,
  Object3D,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";

const ViewDirection = new Vector3(0.85, 0.55, 1).normalize();
const Direction = new Vector3();
const WorldUp = new Vector3(0, 1, 0);
const CameraRight = new Vector3();
const CameraUp = new Vector3();
const Corner = new Vector3();
const Dummy = new Object3D();
const Heading = new Vector3();
const Forward = new Vector3(0, 0, 1);
const MinPolar = 0.08;
const MaxPolar = Math.PI - 0.08;

const Initial = (() => {
  const config = BoidsConfigs[0];
  if (!config) {
    throw new Error("No boids configs");
  }
  return { key: config.key, options: config.value() };
})();

type Bounds = {
  center: Vector3;
  size: Vector3;
};

function ConeMarker(): ConeGeometry {
  const geometry = new ConeGeometry(0.8, 3.2, 5);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

function createMesh(count: number): InstancedMesh {
  const mesh = new InstancedMesh(
    ConeMarker(),
    new MeshLambertMaterial({ color: 0x6e6e6e }),
    Math.max(count, 1),
  );
  mesh.count = count;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  return mesh;
}

function writeInstances(mesh: InstancedMesh, flock: Flock) {
  const { width, height, depth } = flock.size;
  const originX = width / 2;
  const originY = height / 2;
  const originZ = depth / 2;
  mesh.count = flock.boids.length;
  for (let i = 0; i < flock.boids.length; i++) {
    const boid = flock.boids[i];
    if (!boid) {
      continue;
    }
    Dummy.position.set(
      boid.position.x - originX,
      boid.position.y - originY,
      boid.position.z - originZ,
    );
    Heading.set(boid.velocity.x, boid.velocity.y, boid.velocity.z);
    if (Heading.lengthSq() > 1e-8) {
      Heading.normalize();
      Dummy.quaternion.setFromUnitVectors(Forward, Heading);
    } else {
      Dummy.quaternion.identity();
    }
    Dummy.updateMatrix();
    mesh.setMatrixAt(i, Dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

function createBounds(size: Size): LineSegments {
  const box = new BoxGeometry(size.width, size.height, size.depth);
  const geometry = new EdgesGeometry(box);
  box.dispose();
  return new LineSegments(geometry, new LineBasicMaterial({ color: 0xb5b5b5 }));
}

function disposeObject(object: InstancedMesh | LineSegments) {
  object.geometry.dispose();
  const material = object.material;
  if (Array.isArray(material)) {
    for (const entry of material) {
      entry.dispose();
    }
  } else {
    material.dispose();
  }
  object.removeFromParent();
}

function syncDirection(azimuth: number, polar: number) {
  const sinPolar = Math.sin(polar);
  Direction.set(
    sinPolar * Math.sin(azimuth),
    Math.cos(polar),
    sinPolar * Math.cos(azimuth),
  );
}

function placeCamera(camera: PerspectiveCamera, bounds: Bounds) {
  const verticalFov = (camera.fov * Math.PI) / 180;
  const horizontalFov =
    2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect);
  const tanVertical = Math.tan(verticalFov / 2);
  const tanHorizontal = Math.tan(horizontalFov / 2);
  CameraRight.crossVectors(WorldUp, Direction);
  if (CameraRight.lengthSq() < 1e-6) {
    CameraRight.set(1, 0, 0);
  } else {
    CameraRight.normalize();
  }
  CameraUp.crossVectors(Direction, CameraRight).normalize();

  const halfX = bounds.size.x / 2;
  const halfY = bounds.size.y / 2;
  const halfZ = bounds.size.z / 2;
  let distance = 0;
  for (const x of [-halfX, halfX]) {
    for (const y of [-halfY, halfY]) {
      for (const z of [-halfZ, halfZ]) {
        Corner.set(x, y, z);
        const towardCamera = Corner.dot(Direction);
        const horizontal = Math.abs(Corner.dot(CameraRight)) / tanHorizontal;
        const vertical = Math.abs(Corner.dot(CameraUp)) / tanVertical;
        distance = Math.max(
          distance,
          towardCamera + horizontal,
          towardCamera + vertical,
        );
      }
    }
  }

  distance *= 1.08;
  camera.position.copy(bounds.center).addScaledVector(Direction, distance);
  camera.near = Math.max(0.1, distance / 100);
  camera.far = distance * 4;
  camera.lookAt(bounds.center);
  camera.updateProjectionMatrix();
}

function boundsFor(size: Size): Bounds {
  return {
    center: new Vector3(0, 0, 0),
    size: new Vector3(size.width, size.height, size.depth),
  };
}

function readNumber(value: string, min: number, max: number): number | null {
  if (value.trim() === "") {
    return null;
  }
  const next = Number(value);
  if (!Number.isFinite(next)) {
    return null;
  }
  return Math.min(max, Math.max(min, next));
}

function formatValue(value: number, step: number): string {
  if (step >= 1) {
    return String(Math.round(value));
  }
  if (step >= 0.1) {
    return value.toFixed(1);
  }
  return value.toFixed(2);
}

function snap(value: number, step: number): number {
  const places = step >= 0.1 ? 1 : 2;
  return Number((Math.round(value / step) * step).toFixed(places));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function present(steering: SteeringConfig): SteeringConfig {
  return {
    ...steering,
    separation: {
      weight: clamp(snap(steering.separation.weight, 0.05), 0, 8),
      radius: clamp(snap(steering.separation.radius, 0.5), 0, 80),
    },
    alignment: {
      weight: clamp(snap(steering.alignment.weight, 0.05), 0, 8),
      radius: clamp(snap(steering.alignment.radius, 0.5), 0, 80),
    },
    cohesion: {
      weight: clamp(snap(steering.cohesion.weight, 0.05), 0, 8),
      radius: clamp(snap(steering.cohesion.radius, 0.5), 0, 80),
    },
  };
}

function sameRules(left: SteeringConfig, right: SteeringConfig): boolean {
  return (
    left.separation.weight === right.separation.weight &&
    left.separation.radius === right.separation.radius &&
    left.alignment.weight === right.alignment.weight &&
    left.alignment.radius === right.alignment.radius &&
    left.cohesion.weight === right.cohesion.weight &&
    left.cohesion.radius === right.cohesion.radius
  );
}

function moodColor(mood: string): string {
  if (mood === "Scattering") {
    return "#ffb087";
  }
  if (mood === "Landing" || mood === "Landed") {
    return "#c4a574";
  }
  if (mood === "Taking off") {
    return "#9dcfb0";
  }
  if (mood === "Aligning") {
    return "#8fd0ff";
  }
  return "#d7d7d7";
}

function MoodLabel(phase: ReturnType<typeof FlockPhase>): string {
  if (phase === "scatter") {
    return "Scattering";
  }
  if (phase === "land") {
    return "Landing";
  }
  if (phase === "ground") {
    return "Landed";
  }
  if (phase === "takeoff") {
    return "Taking off";
  }
  if (phase === "shift") {
    return "Shifting";
  }
  return "Aligning";
}

export default function BoidsScene() {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const flockRef = useRef<Flock | null>(null);
  const meshRef = useRef<InstancedMesh | null>(null);
  const linesRef = useRef<LineSegments | null>(null);
  const boundsRef = useRef<Bounds | null>(null);
  const frameRef = useRef<(bounds: Bounds) => void>(() => {});
  const [preset, setPreset] = useState(Initial.key);
  const [count, setCount] = useState(Initial.options.count);
  const [size, setSize] = useState(Initial.options.size);
  const [seed, setSeed] = useState(Initial.options.seed ?? Initial.key);
  const [steering, setSteering] = useState(Initial.options.steering);
  const [live, setLive] = useState(() =>
    present(ModulateSteering(Initial.options.steering, 1)),
  );
  const [mood, setMood] = useState("Aligning");
  const steeringRef = useRef(steering);
  steeringRef.current = steering;
  const editingRef = useRef(false);
  const publishLiveRef = useRef<(steering: SteeringConfig) => void>(() => {});
  publishLiveRef.current = (next) => {
    const shown = present(next);
    setLive((current) => (sameRules(current, shown) ? current : shown));
  };
  const publishMoodRef = useRef<(label: string) => void>(() => {});
  publishMoodRef.current = (label) => {
    setMood((current) => (current === label ? current : label));
  };
  const { width, height, depth } = size;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) {
      return;
    }

    const renderer = new WebGLRenderer({ antialias: true });
    renderer.setClearColor(0xffffff, 1);
    const canvas = renderer.domElement;
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "none";

    const scene = new Scene();
    sceneRef.current = scene;
    const camera = new PerspectiveCamera(40, 1, 0.1, 2000);
    scene.add(new AmbientLight(0xffffff, 0.62));
    const sun = new DirectionalLight(0xffffff, 1.45);
    sun.position.set(0.55, 1, 0.4);
    scene.add(sun);
    const fill = new DirectionalLight(0xffffff, 0.35);
    fill.position.set(-0.6, 0.25, -0.4);
    scene.add(fill);
    mount.appendChild(canvas);

    const orbit = {
      azimuth: Math.atan2(ViewDirection.x, ViewDirection.z),
      polar: Math.acos(Math.min(1, Math.max(-1, ViewDirection.y))),
    };
    syncDirection(orbit.azimuth, orbit.polar);

    const frame = (bounds: Bounds) => {
      boundsRef.current = bounds;
      placeCamera(camera, bounds);
    };
    frameRef.current = frame;

    const resize = () => {
      const viewWidth = mount.clientWidth;
      const viewHeight = mount.clientHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(viewWidth, viewHeight, false);
      camera.aspect = viewWidth / Math.max(viewHeight, 1);
      camera.updateProjectionMatrix();
      const bounds = boundsRef.current;
      if (bounds) {
        placeCamera(camera, bounds);
      }
    };

    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) {
        return;
      }
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // Capture is only available for an active pointer.
      }
      canvas.style.cursor = "grabbing";
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) {
        return;
      }
      const bounds = boundsRef.current;
      if (!bounds) {
        return;
      }
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      if (dx === 0 && dy === 0) {
        return;
      }
      const span = Math.max(canvas.clientHeight, 1);
      orbit.azimuth -= (2 * Math.PI * dx) / span;
      orbit.polar = Math.min(
        MaxPolar,
        Math.max(MinPolar, orbit.polar - (2 * Math.PI * dy) / span),
      );
      syncDirection(orbit.azimuth, orbit.polar);
      placeCamera(camera, bounds);
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!dragging) {
        return;
      }
      dragging = false;
      canvas.style.cursor = "grab";
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);

    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    let alive = true;
    let last = performance.now();
    let shownAt = 0;
    let raf = 0;
    const tick = (now: number) => {
      if (!alive) {
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const flock = flockRef.current;
      const mesh = meshRef.current;
      if (flock && mesh) {
        StepFlock(flock, dt);
        writeInstances(mesh, flock);
        if (flock.cycle && now - shownAt > 100) {
          shownAt = now;
          if (!editingRef.current) {
            publishLiveRef.current(
              ModulateSteering(flock.steering, FlockAlign(flock)),
            );
          }
          publishMoodRef.current(MoodLabel(FlockPhase(flock)));
        }
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      frameRef.current = () => {};
      boundsRef.current = null;
      sceneRef.current = null;
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) {
      return;
    }

    const flock = CreateFlock({
      size: { width, height, depth },
      count,
      seed,
      steering: steeringRef.current,
      cycle: DefaultCycle,
    });
    flockRef.current = flock;

    const previousMesh = meshRef.current;
    if (previousMesh) {
      disposeObject(previousMesh);
    }
    const mesh = createMesh(flock.boids.length);
    writeInstances(mesh, flock);
    mesh.instanceColor?.setUsage(DynamicDrawUsage);
    scene.add(mesh);
    meshRef.current = mesh;

    const previousLines = linesRef.current;
    if (previousLines) {
      disposeObject(previousLines);
    }
    const lines = createBounds(flock.size);
    scene.add(lines);
    linesRef.current = lines;
    frameRef.current(boundsFor(flock.size));

    return () => {
      disposeObject(mesh);
      if (meshRef.current === mesh) {
        meshRef.current = null;
      }
      disposeObject(lines);
      if (linesRef.current === lines) {
        linesRef.current = null;
      }
      if (flockRef.current === flock) {
        flockRef.current = null;
      }
    };
  }, [count, depth, height, seed, width]);

  useEffect(() => {
    const flock = flockRef.current;
    if (!flock) {
      return;
    }
    ApplySteering(flock, steering);
  }, [steering]);

  useEffect(() => {
    const stop = () => {
      editingRef.current = false;
    };
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, []);

  const applyPreset = (key: string) => {
    const config = BoidsConfigs.find((entry) => entry.key === key);
    if (!config) {
      return;
    }
    const options = config.value();
    setPreset(key);
    setCount(options.count);
    setSize(options.size);
    setSeed(options.seed ?? key);
    setSteering(options.steering);
    setLive(present(ModulateSteering(options.steering, 1)));
  };

  const editCount = (value: number) => {
    setPreset("Custom");
    setCount(value);
  };

  const editSize = (axis: keyof Size, value: number) => {
    setPreset("Custom");
    setSize((current) => ({ ...current, [axis]: value }));
  };

  const editRule = (
    rule: "separation" | "alignment" | "cohesion",
    field: keyof Rule,
    value: number,
  ) => {
    setPreset("Custom");
    setLive((current) => ({
      ...current,
      [rule]: { ...current[rule], [field]: value },
    }));
    const flock = flockRef.current;
    const factor = SteeringFactor(
      flock ? FlockAlign(flock) : null,
      rule,
      field,
    );
    const limit = field === "weight" ? 4 : 80;
    const baseValue = clamp(value / factor, 0, limit);
    setSteering((current) => ({
      ...current,
      [rule]: { ...current[rule], [field]: baseValue },
    }));
  };

  const editSteering = (patch: Partial<SteeringConfig>) => {
    setPreset("Custom");
    setSteering((current) => ({ ...current, ...patch }));
  };

  return (
    <div ref={mountRef} style={stageStyle}>
      <form
        onSubmit={(event) => event.preventDefault()}
        onPointerDown={() => {
          editingRef.current = true;
        }}
        style={panelStyle}
      >
        <div style={moodRowStyle}>
          <span style={sectionStyle}>Mood</span>
          <span style={{ color: moodColor(mood) }}>{mood}</span>
        </div>
        <label style={fieldStyle}>
          Preset
          <select
            value={preset}
            onChange={(event) => applyPreset(event.target.value)}
            style={controlStyle}
          >
            {preset === "Custom" ? (
              <option value="Custom">Custom</option>
            ) : null}
            {BoidsConfigs.map((entry) => (
              <option key={entry.key} value={entry.key}>
                {entry.key}
              </option>
            ))}
          </select>
        </label>
        <NumberField
          label="Boids"
          value={count}
          min={1}
          max={1200}
          step={1}
          onChange={editCount}
        />
        <div style={rowStyle}>
          <NumberField
            label="Width"
            value={width}
            min={16}
            max={512}
            step={1}
            onChange={(value) => editSize("width", value)}
          />
          <NumberField
            label="Height"
            value={height}
            min={16}
            max={512}
            step={1}
            onChange={(value) => editSize("height", value)}
          />
          <NumberField
            label="Depth"
            value={depth}
            min={16}
            max={512}
            step={1}
            onChange={(value) => editSize("depth", value)}
          />
        </div>
        <RuleFields
          label="Separation"
          rule={live.separation}
          onWeight={(value) => editRule("separation", "weight", value)}
          onRadius={(value) => editRule("separation", "radius", value)}
        />
        <RuleFields
          label="Alignment"
          rule={live.alignment}
          onWeight={(value) => editRule("alignment", "weight", value)}
          onRadius={(value) => editRule("alignment", "radius", value)}
        />
        <RuleFields
          label="Cohesion"
          rule={live.cohesion}
          onWeight={(value) => editRule("cohesion", "weight", value)}
          onRadius={(value) => editRule("cohesion", "radius", value)}
        />
        <div style={stackStyle}>
          <span style={sectionStyle}>Speed</span>
          <Slider
            label="Min"
            value={steering.minSpeed}
            min={0}
            max={40}
            step={0.5}
            onChange={(value) =>
              editSteering({ minSpeed: Math.min(value, steering.maxSpeed) })
            }
          />
          <Slider
            label="Max"
            value={steering.maxSpeed}
            min={1}
            max={60}
            step={0.5}
            onChange={(value) =>
              editSteering({
                maxSpeed: value,
                minSpeed: Math.min(steering.minSpeed, value),
              })
            }
          />
          <Slider
            label="Force"
            value={steering.maxForce}
            min={0}
            max={30}
            step={0.5}
            onChange={(value) => editSteering({ maxForce: value })}
          />
          <Slider
            label="Horizontal"
            value={steering.level}
            min={0}
            max={4}
            step={0.05}
            onChange={(value) => editSteering({ level: value })}
          />
        </div>
        <div style={stackStyle}>
          <span style={sectionStyle}>Edges</span>
          <Slider
            label="Weight"
            value={steering.bounds.weight}
            min={0}
            max={6}
            step={0.05}
            onChange={(value) =>
              editSteering({ bounds: { ...steering.bounds, weight: value } })
            }
          />
          <Slider
            label="Margin"
            value={steering.bounds.margin}
            min={0}
            max={40}
            step={0.5}
            onChange={(value) =>
              editSteering({ bounds: { ...steering.bounds, margin: value } })
            }
          />
        </div>
      </form>
    </div>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label style={fieldStyle}>
      {label}
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => {
          const next = readNumber(event.target.value, min, max);
          if (next !== null) {
            onChange(next);
          }
        }}
        style={controlStyle}
      />
    </label>
  );
}

function RuleFields({
  label,
  rule,
  onWeight,
  onRadius,
}: {
  label: string;
  rule: Rule;
  onWeight: (value: number) => void;
  onRadius: (value: number) => void;
}) {
  return (
    <div style={stackStyle}>
      <span style={sectionStyle}>{label}</span>
      <Slider
        label="Weight"
        value={rule.weight}
        min={0}
        max={8}
        step={0.05}
        onChange={onWeight}
      />
      <Slider
        label="Radius"
        value={rule.radius}
        min={0}
        max={80}
        step={0.5}
        onChange={onRadius}
      />
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label style={sliderStyle}>
      <span style={sliderHeaderStyle}>
        {label}
        <span>{formatValue(value, step)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        style={rangeStyle}
      />
    </label>
  );
}

const stageStyle = {
  position: "fixed",
  inset: 0,
  background: "#ffffff",
} as const;

const panelStyle = {
  position: "absolute",
  top: 16,
  left: 16,
  zIndex: 1,
  display: "flex",
  flexDirection: "column",
  gap: 10,
  width: 280,
  maxWidth: "calc(100vw - 32px)",
  maxHeight: "calc(100% - 32px)",
  overflow: "auto",
  boxSizing: "border-box",
  padding: 12,
  background: "rgba(0, 0, 0, 0.72)",
  color: "#ffffff",
  borderRadius: 8,
  font: "13px/1.2 system-ui, sans-serif",
} as const;

const fieldStyle = {
  display: "flex",
  flexDirection: "column",
  gap: 4,
} as const;

const rowStyle = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr 1fr",
  gap: 8,
} as const;

const stackStyle = {
  display: "flex",
  flexDirection: "column",
  gap: 6,
} as const;

const sectionStyle = {
  color: "#bdbdbd",
  font: "11px/1.2 system-ui, sans-serif",
  letterSpacing: "0.04em",
  textTransform: "uppercase",
} as const;

const moodRowStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  font: "12px/1.2 system-ui, sans-serif",
  letterSpacing: "0.04em",
  textTransform: "uppercase",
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

const sliderStyle = {
  display: "flex",
  flexDirection: "column",
  gap: 2,
} as const;

const sliderHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  gap: 8,
} as const;

const rangeStyle = {
  width: "100%",
  margin: 0,
  accentColor: "#8fd0ff",
} as const;
