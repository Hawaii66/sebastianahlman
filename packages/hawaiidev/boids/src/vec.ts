import type { Vec3 } from "./types";

export function Length(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

export function AddScaled(out: Vec3, a: Vec3, b: Vec3, scale: number): Vec3 {
  const x = a.x + b.x * scale;
  const y = a.y + b.y * scale;
  const z = a.z + b.z * scale;
  out.x = x;
  out.y = y;
  out.z = z;
  return out;
}

export function SetLength(out: Vec3, v: Vec3, length: number): Vec3 {
  const mag = Math.hypot(v.x, v.y, v.z);
  if (mag < 1e-8) {
    out.x = 0;
    out.y = 0;
    out.z = 0;
    return out;
  }
  const scale = length / mag;
  out.x = v.x * scale;
  out.y = v.y * scale;
  out.z = v.z * scale;
  return out;
}
