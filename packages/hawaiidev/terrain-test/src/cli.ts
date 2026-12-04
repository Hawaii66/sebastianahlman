import { fileURLToPath } from "node:url";
import { generateDefaultTerrains } from "./index";

const outputDir =
  process.argv[2] ?? fileURLToPath(new URL("../output", import.meta.url));
const seed = process.argv[3];
const files = generateDefaultTerrains(outputDir, seed);

for (const file of files) {
  console.log(file);
}
