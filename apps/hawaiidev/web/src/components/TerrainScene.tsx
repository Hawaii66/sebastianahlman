import {
  GenerateTerrain,
  type Terrain,
  TerrainConfigs,
} from "@sebastianahlman/terrain";
import { useEffect, useRef, useState } from "react";
import {
  AmbientLight,
  BufferGeometry,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";

const DefaultSeed = "default";
const DefaultType = "Grass";
const ViewDirection = new Vector3(0.5, 0.62, 1).normalize();
const Direction = new Vector3();
const WorldUp = new Vector3(0, 1, 0);
const CameraRight = new Vector3();
const CameraUp = new Vector3();
const Corner = new Vector3();
const MinPolar = 0.18;
const MaxPolar = Math.PI / 2 - 0.05;

type Bounds = {
  center: Vector3;
  size: Vector3;
};

function terrainFor(type: string, seed: string): Terrain {
  const config =
    TerrainConfigs.find((entry) => entry.key === type) ?? TerrainConfigs[0];
  if (!config) {
    throw new Error("No terrain configs");
  }
  return GenerateTerrain(config.value(seed));
}

function addVertex(
  positions: Float32Array,
  colors: Float32Array,
  cursor: number,
  x: number,
  y: number,
  z: number,
  red: number,
  green: number,
  blue: number,
): number {
  const offset = cursor * 3;
  positions[offset] = x;
  positions[offset + 1] = y;
  positions[offset + 2] = z;
  colors[offset] = red;
  colors[offset + 1] = green;
  colors[offset + 2] = blue;
  return cursor + 1;
}

function addQuad(
  positions: Float32Array,
  colors: Float32Array,
  cursor: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
  dx: number,
  dy: number,
  dz: number,
  red: number,
  green: number,
  blue: number,
): number {
  let next = cursor;
  next = addVertex(positions, colors, next, ax, ay, az, red, green, blue);
  next = addVertex(positions, colors, next, bx, by, bz, red, green, blue);
  next = addVertex(positions, colors, next, cx, cy, cz, red, green, blue);
  next = addVertex(positions, colors, next, ax, ay, az, red, green, blue);
  next = addVertex(positions, colors, next, cx, cy, cz, red, green, blue);
  next = addVertex(positions, colors, next, dx, dy, dz, red, green, blue);
  return next;
}

function terracedGeometry(terrain: Terrain): BufferGeometry {
  const { width, height } = terrain.size;
  const levels = new Int16Array(width * height);
  const color = new Color();
  const cellColors = new Float32Array(width * height * 3);

  for (const cell of terrain.cells) {
    const index = cell.position.y * width + cell.position.x;
    levels[index] = cell.height;
    color.set(cell.color);
    cellColors[index * 3] = color.r;
    cellColors[index * 3 + 1] = color.g;
    cellColors[index * 3 + 2] = color.b;
  }

  const levelAt = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= width || y >= height) {
      return 0;
    }
    return levels[y * width + x];
  };

  const maxVertices = width * height * 30;
  const positions = new Float32Array(maxVertices * 3);
  const colors = new Float32Array(maxVertices * 3);
  let cursor = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const level = levelAt(x, y);
      const colorIndex = (y * width + x) * 3;
      const red = cellColors[colorIndex] ?? 0;
      const green = cellColors[colorIndex + 1] ?? 0;
      const blue = cellColors[colorIndex + 2] ?? 0;

      cursor = addQuad(
        positions,
        colors,
        cursor,
        x,
        level,
        y,
        x,
        level,
        y + 1,
        x + 1,
        level,
        y + 1,
        x + 1,
        level,
        y,
        red,
        green,
        blue,
      );

      const east = levelAt(x + 1, y);
      if (level > east) {
        cursor = addQuad(
          positions,
          colors,
          cursor,
          x + 1,
          east,
          y,
          x + 1,
          level,
          y,
          x + 1,
          level,
          y + 1,
          x + 1,
          east,
          y + 1,
          red,
          green,
          blue,
        );
      }

      const west = levelAt(x - 1, y);
      if (level > west) {
        cursor = addQuad(
          positions,
          colors,
          cursor,
          x,
          west,
          y + 1,
          x,
          level,
          y + 1,
          x,
          level,
          y,
          x,
          west,
          y,
          red,
          green,
          blue,
        );
      }

      const south = levelAt(x, y + 1);
      if (level > south) {
        cursor = addQuad(
          positions,
          colors,
          cursor,
          x,
          south,
          y + 1,
          x + 1,
          south,
          y + 1,
          x + 1,
          level,
          y + 1,
          x,
          level,
          y + 1,
          red,
          green,
          blue,
        );
      }

      const north = levelAt(x, y - 1);
      if (level > north) {
        cursor = addQuad(
          positions,
          colors,
          cursor,
          x + 1,
          north,
          y,
          x,
          north,
          y,
          x,
          level,
          y,
          x + 1,
          level,
          y,
          red,
          green,
          blue,
        );
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(positions.slice(0, cursor * 3), 3),
  );
  geometry.setAttribute(
    "color",
    new Float32BufferAttribute(colors.slice(0, cursor * 3), 3),
  );
  geometry.computeVertexNormals();
  geometry.translate(-width / 2, 0, -height / 2);
  geometry.computeBoundingBox();
  return geometry;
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

export default function TerrainScene() {
  const mountRef = useRef<HTMLDivElement>(null);
  const meshRef = useRef<Mesh | null>(null);
  const boundsRef = useRef<Bounds | null>(null);
  const renderRef = useRef<() => void>(() => {});
  const frameRef = useRef<(bounds: Bounds) => void>(() => {});
  const [seed, setSeed] = useState(DefaultSeed);
  const [type, setType] = useState(DefaultType);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) {
      return;
    }

    const renderer = new WebGLRenderer({ antialias: true });
    renderer.setClearColor(0x111111, 1);
    const canvas = renderer.domElement;
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "none";

    const scene = new Scene();
    const camera = new PerspectiveCamera(40, 1, 0.1, 2000);
    scene.add(new AmbientLight(0xffffff, 0.55));
    const sun = new DirectionalLight(0xffffff, 1.4);
    sun.position.set(0.6, 1, 0.45);
    scene.add(sun);
    const fill = new DirectionalLight(0xffffff, 0.3);
    fill.position.set(-0.5, 0.4, -0.2);
    scene.add(fill);

    const geometry = new BufferGeometry();
    const material = new MeshLambertMaterial({ vertexColors: true });
    const mesh = new Mesh(geometry, material);
    meshRef.current = mesh;
    scene.add(mesh);
    mount.appendChild(canvas);

    const render = () => {
      renderer.render(scene, camera);
    };
    renderRef.current = render;

    const frame = (bounds: Bounds) => {
      boundsRef.current = bounds;
      placeCamera(camera, bounds);
      render();
    };
    frameRef.current = frame;

    const resize = () => {
      const width = mount.clientWidth;
      const height = mount.clientHeight;
      renderer.setPixelRatio(window.devicePixelRatio);
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
      const bounds = boundsRef.current;
      if (bounds) {
        placeCamera(camera, bounds);
      }
      render();
    };

    const orbit = {
      azimuth: Math.atan2(ViewDirection.x, ViewDirection.z),
      polar: Math.acos(Math.min(1, Math.max(-1, ViewDirection.y))),
    };
    syncDirection(orbit.azimuth, orbit.polar);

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
      render();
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

    return () => {
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      renderRef.current = () => {};
      frameRef.current = () => {};
      boundsRef.current = null;
      meshRef.current = null;
      geometry.dispose();
      mesh.geometry.dispose();
      material.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) {
      return;
    }

    const next = terracedGeometry(terrainFor(type, seed));
    const previous = mesh.geometry;
    mesh.geometry = next;
    previous.dispose();

    const box = next.boundingBox;
    if (!box) {
      throw new Error("Terrain mesh has no bounds");
    }
    frameRef.current({
      center: box.getCenter(new Vector3()),
      size: box.getSize(new Vector3()),
    });
  }, [seed, type]);

  return (
    <div
      ref={mountRef}
      style={{
        position: "fixed",
        inset: 0,
        background: "#111111",
      }}
    >
      <form
        onSubmit={(event) => event.preventDefault()}
        style={{
          position: "absolute",
          top: 16,
          left: 16,
          zIndex: 1,
          display: "flex",
          gap: 12,
          padding: 12,
          background: "rgba(0, 0, 0, 0.72)",
          color: "#ffffff",
          borderRadius: 8,
        }}
      >
        <label style={fieldStyle}>
          Seed
          <input
            value={seed}
            onChange={(event) => setSeed(event.target.value)}
            spellCheck={false}
            style={controlStyle}
          />
        </label>
        <label style={fieldStyle}>
          Terrain
          <select
            value={type}
            onChange={(event) => setType(event.target.value)}
            style={controlStyle}
          >
            {TerrainConfigs.map((entry) => (
              <option key={entry.key} value={entry.key}>
                {entry.key}
              </option>
            ))}
          </select>
        </label>
      </form>
    </div>
  );
}

const fieldStyle = {
  display: "flex",
  flexDirection: "column",
  gap: 4,
  font: "13px/1.2 system-ui, sans-serif",
} as const;

const controlStyle = {
  background: "#1a1a1a",
  color: "#ffffff",
  border: "1px solid #444444",
  borderRadius: 4,
  padding: "6px 8px",
  font: "inherit",
  minWidth: 140,
} as const;
