import react from "@astrojs/react";
import { defineConfig } from "astro/config";

const external = (destination) => ({ status: 301, destination });

export default defineConfig({
  site: "https://sebastianahlman.se",
  output: "static",
  integrations: [react()],
  server: { port: 4321 },
  i18n: {
    defaultLocale: "en",
    locales: [
      { path: "en", codes: ["en", "en-US", "en-GB"] },
      { path: "sv", codes: ["sv", "sv-SE"] },
    ],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  redirects: {
    "/reelly": external("https://hawaiidev.sh/projects/reelly"),
    "/enskilda-killer": external(
      "https://hawaiidev.sh/projects/enskilda-killer",
    ),
    "/enskildakiller": external(
      "https://hawaiidev.sh/projects/enskilda-killer",
    ),
    "/akroken": external("https://hawaiidev.sh/projects/akroken"),
    "/åkroken": external("https://hawaiidev.sh/projects/akroken"),
  },
});
