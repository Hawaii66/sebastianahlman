import { useEffect, useRef } from "react";
import * as THREE from "three";
import "./disintegrating-gallery.css";

export type GalleryImage = {
  src: string;
  alt: string;
};

type Props = {
  images: GalleryImage[];
  label?: string;
};

const COLS = 14;
const ROWS = 20;
/** Displate pixel size: 341 × 478 */
const IMAGE_ASPECT = 341 / 478;
const CARD_H = 3.3;
const CARD_W = CARD_H * IMAGE_ASPECT;
const GAP = 0.42;
const EDGE = 0.95;
/** Slight overlap so abutting tiles don't leave hairline gaps. */
const TILE_OVERLAP = 1.02;

function hash(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function loadTexture(src: string) {
  return new Promise<THREE.Texture>((resolve, reject) => {
    new THREE.TextureLoader().load(
      src,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.generateMipmaps = false;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.wrapS = THREE.ClampToEdgeWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        resolve(texture);
      },
      undefined,
      reject,
    );
  });
}

function buildCard(texture: THREE.Texture, index: number) {
  const group = new THREE.Group();
  group.userData.index = index;
  const tileW = CARD_W / COLS;
  const tileH = CARD_H / ROWS;

  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const geometry = new THREE.PlaneGeometry(
        tileW * TILE_OVERLAP,
        tileH * TILE_OVERLAP,
      );
      const uvs = geometry.attributes.uv;
      // Expand UVs with the same overlap so texture stays aligned (no stretch seams).
      const uPad = ((TILE_OVERLAP - 1) / 2) / COLS;
      const vPad = ((TILE_OVERLAP - 1) / 2) / ROWS;
      const u0 = col / COLS - uPad;
      const u1 = (col + 1) / COLS + uPad;
      const v0 = 1 - (row + 1) / ROWS - vPad;
      const v1 = 1 - row / ROWS + vPad;
      for (let i = 0; i < uvs.count; i += 1) {
        const u = uvs.getX(i);
        const v = uvs.getY(i);
        uvs.setXY(i, u0 + u * (u1 - u0), v0 + v * (v1 - v0));
      }
      uvs.needsUpdate = true;

      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(geometry, material);
      const baseX = -CARD_W / 2 + tileW * (col + 0.5);
      const baseY = CARD_H / 2 - tileH * (row + 0.5);
      mesh.position.set(baseX, baseY, 0);
      mesh.userData = {
        baseX,
        baseY,
        seed: hash(index * 997 + row * 37 + col * 13),
        seed2: hash(index * 421 + row * 19 + col * 7),
      };
      group.add(mesh);
    }
  }
  return group;
}

export default function DisintegratingGallery({ images, label }: Props) {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas || images.length === 0) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let disposed = false;
    let frame = 0;
    let width = 0;
    let height = 0;
    let contentLeft = -1;
    let contentRight = 1;
    let dpr = 1;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
    camera.position.z = 5;

    const strip = new THREE.Group();
    scene.add(strip);

    const step = CARD_W + GAP;
    const span = images.length * step;
    let offset = 0;
    let velocity = reduce ? 0 : 0.006;
    let dragging = false;
    let lastX = 0;
    let lastT = 0;

    const cards: THREE.Group[] = [];

    const resize = () => {
      const rootRect = root.getBoundingClientRect();
      const canvasRect = canvas.getBoundingClientRect();
      width = Math.max(1, canvasRect.width);
      height = Math.max(1, canvasRect.height);
      const contentW = Math.max(1, rootRect.width);
      const contentH = Math.max(1, rootRect.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);

      // Extra vertical room so cards sit inset and shards clear the badges.
      const contentViewH = CARD_H * 1.42;
      const contentViewW = contentViewH * (contentW / contentH);
      const scaleX = width / contentW;
      const scaleY = height / contentH;
      camera.left = (-contentViewW / 2) * scaleX;
      camera.right = (contentViewW / 2) * scaleX;
      camera.top = (contentViewH / 2) * scaleY;
      camera.bottom = (-contentViewH / 2) * scaleY;
      camera.updateProjectionMatrix();
      contentLeft = -contentViewW / 2;
      contentRight = contentViewW / 2;
    };

    const onPointerDown = (event: PointerEvent) => {
      dragging = true;
      velocity = 0;
      lastX = event.clientX;
      lastT = performance.now();
      root.setPointerCapture(event.pointerId);
      root.dataset.dragging = "true";
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      const now = performance.now();
      const dx = event.clientX - lastX;
      const dt = Math.max(8, now - lastT);
      const worldPerPixel = (camera.right - camera.left) / Math.max(1, width);
      offset += dx * worldPerPixel;
      velocity = (dx * worldPerPixel) / (dt / 16.67);
      lastX = event.clientX;
      lastT = now;
    };

    const endDrag = (event: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      root.releasePointerCapture(event.pointerId);
      delete root.dataset.dragging;
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const worldPerPixel = (camera.right - camera.left) / Math.max(1, width);
      offset -= event.deltaY * worldPerPixel * 0.55;
      velocity = 0;
    };

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        offset += step;
        velocity = 0;
      }
      if (event.key === "ArrowRight") {
        offset -= step;
        velocity = 0;
      }
    };

    const updateTiles = () => {
      const edgeBand = (contentRight - contentLeft) * 0.24;

      for (const card of cards) {
        const cardWorldX = card.position.x;
        for (const child of card.children) {
          const mesh = child as THREE.Mesh;
          const { baseX, baseY, seed, seed2 } = mesh.userData as {
            baseX: number;
            baseY: number;
            seed: number;
            seed2: number;
          };
          const worldX = cardWorldX + baseX;
          let edge = 0;
          if (worldX < contentLeft + edgeBand) {
            edge = 1 - (worldX - contentLeft) / edgeBand;
          } else if (worldX > contentRight - edgeBand) {
            edge = 1 - (contentRight - worldX) / edgeBand;
          }
          edge = THREE.MathUtils.clamp(edge, 0, 1);
          edge = edge * edge * (3 - 2 * edge);

          if (reduce || edge <= 0.001) {
            mesh.visible = true;
            mesh.position.set(baseX, baseY, 0);
            mesh.rotation.z = 0;
            (mesh.material as THREE.MeshBasicMaterial).opacity = 1;
            continue;
          }

          const outward = worldX < 0 ? -1 : 1;
          const scatter = EDGE * edge;
          // Stay fully invisible until well into the band, then fade in quickly.
          const appear = THREE.MathUtils.clamp(1 - edge / 0.42, 0, 1);
          const opacity = appear * appear;
          mesh.visible = opacity > 0.02;
          mesh.position.set(
            baseX + outward * (0.28 + seed * 0.9) * scatter,
            // Bias scatter downward so shards don't climb over the badges.
            baseY + ((seed2 - 0.5) * 0.7 - 0.28) * scatter,
            edge * 0.14,
          );
          mesh.rotation.z = (seed - 0.5) * 0.4 * edge;
          (mesh.material as THREE.MeshBasicMaterial).opacity = opacity;
        }

        const centerDist =
          Math.abs(cardWorldX) / Math.max(0.001, contentRight);
        const scale = THREE.MathUtils.lerp(1.03, 0.95, Math.min(1, centerDist));
        card.scale.setScalar(reduce ? 1 : scale);
      }
    };

    const tick = () => {
      if (disposed) return;
      frame = requestAnimationFrame(tick);
      if (!dragging) {
        if (Math.abs(velocity) > 0.001) {
          offset += velocity;
          velocity *= 0.92;
        } else if (!reduce) {
          offset += 0.01;
        }
      }
      while (offset > span) offset -= span;
      while (offset < 0) offset += span;

      for (let i = 0; i < cards.length; i += 1) {
        let x = i * step + offset;
        x = ((x % span) + span) % span;
        if (x > span / 2) x -= span;
        x -= step * 0.5;
        cards[i].position.x = x;
      }
      updateTiles();
      renderer.render(scene, camera);
    };

    const setup = async () => {
      const textures = await Promise.all(
        images.map((image) => loadTexture(image.src)),
      );
      if (disposed) {
        for (const texture of textures) texture.dispose();
        return;
      }
      textures.forEach((texture, index) => {
        const card = buildCard(texture, index);
        cards.push(card);
        strip.add(card);
      });
      resize();
      tick();
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    root.addEventListener("pointerdown", onPointerDown);
    root.addEventListener("pointermove", onPointerMove);
    root.addEventListener("pointerup", endDrag);
    root.addEventListener("pointercancel", endDrag);
    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("keydown", onKey);
    void setup();

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerup", endDrag);
      root.removeEventListener("pointercancel", endDrag);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("keydown", onKey);
      for (const card of cards) {
        for (const child of card.children) {
          const mesh = child as THREE.Mesh;
          mesh.geometry.dispose();
          (mesh.material as THREE.Material).dispose();
        }
      }
      renderer.dispose();
    };
  }, [images]);

  return (
    <section
      ref={rootRef}
      className="disintegrate-gallery"
      aria-label={label ?? "Displate gallery"}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: focusable for arrow-key scrolling
      tabIndex={0}
    >
      <canvas ref={canvasRef} className="disintegrate-gallery-canvas" />
    </section>
  );
}
