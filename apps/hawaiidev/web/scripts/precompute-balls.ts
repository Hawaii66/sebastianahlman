import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { SimulateBalls } from "@sebastianahlman/verlet";
import { EncodeBrandBalls } from "../src/lib/brand-balls-format";

// Runner sets cwd to apps/hawaiidev/web.
const Root = process.cwd();
const OutFile = join(Root, "public/balls/hawaiidev.bin.gz");
const FontSource = join(
  Root,
  "node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2",
);

const BrandText = "hawaiidev";
const MarkSize = 320;
const SimSize = 120;
const Radius = 0.8;
const FrameRate = 30;
const Seed = "hawaiidev";
const Accent = "#ffb14a";
const Background = "#141414";

function RenderMark(workDir: string): Uint8ClampedArray {
  const woff2 = join(workDir, "space-grotesk.woff2");
  const ttf = join(workDir, "space-grotesk.ttf");
  const png = join(workDir, "mark.png");
  const rgba = join(workDir, "mark.rgba");

  writeFileSync(woff2, readFileSync(FontSource));
  execFileSync("woff2_decompress", [woff2]);

  let pointSize = Math.floor(MarkSize * 0.18);
  while (pointSize > 10) {
    const textWidth = Number(
      execFileSync(
        "magick",
        [
          "-font",
          ttf,
          "-pointsize",
          String(pointSize),
          "-format",
          "%[fx:w]",
          `label:${BrandText}`,
          "info:",
        ],
        { encoding: "utf8" },
      ).trim(),
    );
    if (Number.isFinite(textWidth) && textWidth <= MarkSize * 0.9) {
      break;
    }
    pointSize -= 1;
  }

  console.log(`Mark point size ${pointSize}`);
  execFileSync("magick", [
    "-size",
    `${MarkSize}x${MarkSize}`,
    `xc:${Background}`,
    "-font",
    ttf,
    "-fill",
    Accent,
    "-pointsize",
    String(pointSize),
    "-gravity",
    "center",
    "-annotate",
    "+0+2",
    BrandText,
    "-depth",
    "8",
    png,
  ]);
  execFileSync("magick", [png, "-depth", "8", `rgba:${rgba}`]);
  return new Uint8ClampedArray(readFileSync(rgba));
}

function Main() {
  const workDir = join(tmpdir(), `brand-balls-${process.pid}`);
  mkdirSync(workDir, { recursive: true });
  console.log("Rendering mark…");
  const data = RenderMark(workDir);
  console.log("Simulating balls…");
  const started = Date.now();
  const animation = SimulateBalls(
    { width: MarkSize, height: MarkSize, data },
    { size: SimSize, radius: Radius, frameRate: FrameRate, seed: Seed },
  );
  console.log(
    `Sim done in ${((Date.now() - started) / 1000).toFixed(1)}s · ${animation.frames.length} frames · ${animation.colors.length} balls`,
  );

  const encoded = EncodeBrandBalls({
    ...animation,
    frameRate: FrameRate,
  });
  const compressed = gzipSync(encoded, { level: 9 });
  mkdirSync(dirname(OutFile), { recursive: true });
  writeFileSync(OutFile, compressed);
  console.log(
    `Wrote ${OutFile} (${(compressed.byteLength / 1024 / 1024).toFixed(2)} MiB gz, ${(encoded.byteLength / 1024 / 1024).toFixed(2)} MiB raw)`,
  );
}

Main();
