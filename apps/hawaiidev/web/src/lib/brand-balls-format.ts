import type { BallAnimation, BallColor, BallFrame } from "@sebastianahlman/verlet";

const Magic = 0x48424131; // HBA1
const Version = 3;

/**
 * Public asset path the site loads.
 * Use a non-.gz name so servers don't set Content-Encoding and double-inflate.
 */
export const BrandBallsAssetPath = "/balls/hawaiidev.hba";
export const BrandBallsFileName = "hawaiidev.hba";

export type BrandBallsPayload = BallAnimation & {
  frameRate: number;
};

function PositionBytes(frames: BallFrame[]): number {
  let bytes = 0;
  for (const frame of frames) {
    bytes += 4 + 4 + frame.count * 2 * 2;
  }
  return bytes;
}

export function EncodeBrandBalls(payload: BrandBallsPayload): Uint8Array {
  const { width, height, radius, frameRate, colors, frames } = payload;
  const bytes =
    4 + 4 + 4 + 4 + 4 + 4 + 4 + 4 + colors.length * 4 + PositionBytes(frames);

  const buffer = new ArrayBuffer(bytes);
  const view = new DataView(buffer);
  let offset = 0;
  const writeU32 = (value: number) => {
    view.setUint32(offset, value, true);
    offset += 4;
  };
  const writeF32 = (value: number) => {
    view.setFloat32(offset, value, true);
    offset += 4;
  };
  const writeU16 = (value: number) => {
    view.setUint16(offset, value, true);
    offset += 2;
  };

  writeU32(Magic);
  writeU32(Version);
  writeF32(width);
  writeF32(height);
  writeF32(radius);
  writeF32(frameRate);
  writeU32(colors.length);
  for (const color of colors) {
    view.setUint8(offset, color.r);
    view.setUint8(offset + 1, color.g);
    view.setUint8(offset + 2, color.b);
    view.setUint8(offset + 3, color.a);
    offset += 4;
  }
  writeU32(frames.length);

  const scaleX = width > 0 ? 65535 / width : 0;
  const scaleY = height > 0 ? 65535 / height : 0;
  for (const frame of frames) {
    writeF32(frame.time);
    writeU32(frame.count);
    for (let i = 0; i < frame.count; i++) {
      const x = frame.positions[i * 2] ?? 0;
      const y = frame.positions[i * 2 + 1] ?? 0;
      writeU16(Math.max(0, Math.min(65535, Math.round(x * scaleX))));
      writeU16(Math.max(0, Math.min(65535, Math.round(y * scaleY))));
    }
  }

  return new Uint8Array(buffer);
}

export function DecodeBrandBalls(bytes: Uint8Array): BrandBallsPayload {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 0;
  const readU32 = () => {
    const value = view.getUint32(offset, true);
    offset += 4;
    return value;
  };
  const readF32 = () => {
    const value = view.getFloat32(offset, true);
    offset += 4;
    return value;
  };
  const readU16 = () => {
    const value = view.getUint16(offset, true);
    offset += 2;
    return value;
  };

  const magic = readU32();
  if (magic !== Magic) {
    throw new Error("Invalid brand balls file");
  }
  const version = readU32();
  if (version !== Version) {
    throw new Error(`Unsupported brand balls version ${version}`);
  }

  const width = readF32();
  const height = readF32();
  const radius = readF32();
  const frameRate = readF32();
  const colorCount = readU32();
  const colors: BallColor[] = [];
  for (let i = 0; i < colorCount; i++) {
    colors.push({
      r: view.getUint8(offset),
      g: view.getUint8(offset + 1),
      b: view.getUint8(offset + 2),
      a: view.getUint8(offset + 3),
    });
    offset += 4;
  }

  const frameCount = readU32();
  const frames: BallFrame[] = [];
  const invX = width / 65535;
  const invY = height / 65535;
  for (let i = 0; i < frameCount; i++) {
    const time = readF32();
    const count = readU32();
    const positions = new Float32Array(count * 2);
    for (let p = 0; p < count; p++) {
      positions[p * 2] = readU16() * invX;
      positions[p * 2 + 1] = readU16() * invY;
    }
    frames.push({ time, count, positions });
  }

  return {
    width,
    height,
    size: width,
    radius,
    frameRate,
    colors,
    frames,
  };
}

export async function GzipBytes(bytes: Uint8Array): Promise<Blob> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const stream = new Blob([copy])
    .stream()
    .pipeThrough(new CompressionStream("gzip"));
  return new Response(stream).blob();
}

export async function UngzipBytes(buffer: ArrayBuffer): Promise<Uint8Array> {
  const stream = new Blob([buffer])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  const raw = await new Response(stream).arrayBuffer();
  return new Uint8Array(raw);
}

function LooksLikePayload(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 8) return false;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return view.getUint32(0, true) === Magic;
}

export async function LoadBrandBalls(
  path = BrandBallsAssetPath,
): Promise<BrandBallsPayload> {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Could not load ${path}`);
  }
  const buffer = await response.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  // .gz assets may already be inflated by the browser via Content-Encoding.
  if (LooksLikePayload(bytes)) {
    return DecodeBrandBalls(bytes);
  }
  const raw = await UngzipBytes(buffer);
  if (!LooksLikePayload(raw)) {
    throw new Error("Brand balls payload is corrupt");
  }
  return DecodeBrandBalls(raw);
}

export async function DownloadBrandBalls(
  payload: BrandBallsPayload,
  fileName = BrandBallsFileName,
) {
  const encoded = EncodeBrandBalls(payload);
  const blob = await GzipBytes(encoded);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
