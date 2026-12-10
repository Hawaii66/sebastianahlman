import react from "@astrojs/react";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://hawaiidev.sh",
  output: "static",
  integrations: [react()],
  server: { port: 4322 },
  vite: {
    ssr: {
      noExternal: ["gsap"],
    },
  },
});
