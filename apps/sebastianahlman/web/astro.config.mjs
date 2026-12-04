import react from "@astrojs/react";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://sebastianahlman.se",
  output: "static",
  integrations: [react()],
  server: { port: 4321 },
});
