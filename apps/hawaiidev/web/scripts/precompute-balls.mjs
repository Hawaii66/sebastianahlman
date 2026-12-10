import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const Root = dirname(fileURLToPath(import.meta.url));
const WebRoot = join(Root, "..");
const RepoRoot = join(WebRoot, "../../..");

const esbuildBin = join(
  RepoRoot,
  "node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/bin/esbuild",
);
const verletEntry = join(
  RepoRoot,
  "packages/hawaiidev/verlet/src/index.ts",
);
const outDir = mkdtempSync(join(tmpdir(), "precompute-balls-"));
const outfile = join(outDir, "precompute-balls.mjs");

const build = spawnSync(
  esbuildBin,
  [
    join(Root, "precompute-balls.ts"),
    "--bundle",
    "--platform=node",
    "--format=esm",
    `--outfile=${outfile}`,
    `--alias:@sebastianahlman/verlet=${verletEntry}`,
    "--packages=external",
  ],
  { stdio: "inherit" },
);
if (build.status !== 0) {
  rmSync(outDir, { recursive: true, force: true });
  process.exit(build.status ?? 1);
}

const run = spawnSync(process.execPath, [outfile], {
  stdio: "inherit",
  cwd: WebRoot,
});
rmSync(outDir, { recursive: true, force: true });
process.exit(run.status ?? 1);
