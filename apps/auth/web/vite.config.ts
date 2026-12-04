import path from "node:path";
import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ command, isPreview }) => {
  // Cloudflare's Vite plugin currently throws `module is not defined` in
  // `configureServer` for this stack. Use Node SSR for `vite dev`; keep the
  // Workers plugin for build/preview/deploy.
  const useCloudflare =
    command === "build" ||
    Boolean(isPreview) ||
    process.env.CLOUDFLARE_DEV === "1";

  return {
    server: {
      host: "127.0.0.1",
      port: 3000,
    },
    resolve: useCloudflare
      ? undefined
      : {
          alias: {
            "cloudflare:workers": path.resolve(
              rootDir,
              "src/lib/cloudflare-workers-shim.ts",
            ),
          },
        },
    plugins: [
      ...(useCloudflare
        ? [cloudflare({ viteEnvironment: { name: "ssr" } })]
        : []),
      tanstackStart(),
      viteReact(),
    ],
  };
});
