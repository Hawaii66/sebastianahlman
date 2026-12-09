export function ColorToRgb(color: string): [number, number, number] {
  const [red, green, blue] = HexChannels(color);
  return [SrgbToLinear(red), SrgbToLinear(green), SrgbToLinear(blue)];
}

export function VaryColor(color: string, variation: number): string {
  const [hue, saturation, lightness] = HexToHsl(color);
  const next = Math.min(
    1,
    Math.max(0, lightness + (Math.random() - 0.5) * variation),
  );
  return HslToHex(hue, saturation, next);
}

function HexChannels(color: string): [number, number, number] {
  const value = Number.parseInt(color.slice(1), 16);
  return [
    ((value >> 16) & 255) / 255,
    ((value >> 8) & 255) / 255,
    (value & 255) / 255,
  ];
}

function SrgbToLinear(channel: number): number {
  return channel <= 0.04045
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4;
}

function HexToHsl(color: string): [number, number, number] {
  const [red, green, blue] = HexChannels(color);
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  if (max === min) {
    return [0, 0, lightness];
  }

  const delta = max - min;
  const saturation =
    lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let hue: number;
  if (max === red) {
    hue = (green - blue) / delta + (green < blue ? 6 : 0);
  } else if (max === green) {
    hue = (blue - red) / delta + 2;
  } else {
    hue = (red - green) / delta + 4;
  }
  return [hue / 6, saturation, lightness];
}

function HslToHex(hue: number, saturation: number, lightness: number): string {
  if (saturation === 0) {
    const gray = Math.round(lightness * 255);
    return `#${Channel(gray)}${Channel(gray)}${Channel(gray)}`;
  }

  const q =
    lightness < 0.5
      ? lightness * (1 + saturation)
      : lightness + saturation - lightness * saturation;
  const p = 2 * lightness - q;
  const red = Math.round(HueChannel(p, q, hue + 1 / 3) * 255);
  const green = Math.round(HueChannel(p, q, hue) * 255);
  const blue = Math.round(HueChannel(p, q, hue - 1 / 3) * 255);
  return `#${Channel(red)}${Channel(green)}${Channel(blue)}`;
}

function HueChannel(p: number, q: number, t: number): number {
  let hue = t;
  if (hue < 0) {
    hue += 1;
  }
  if (hue > 1) {
    hue -= 1;
  }
  if (hue < 1 / 6) {
    return p + (q - p) * 6 * hue;
  }
  if (hue < 1 / 2) {
    return q;
  }
  if (hue < 2 / 3) {
    return p + (q - p) * (2 / 3 - hue) * 6;
  }
  return p;
}

function Channel(value: number): string {
  return value.toString(16).padStart(2, "0");
}
