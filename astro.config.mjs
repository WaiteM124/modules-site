// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://modules.mileswaite.net",
  output: "server",
  adapter: cloudflare({
    // Local D1 bindings for `astro dev`; not needed (and kept off) under Vitest.
    platformProxy: { enabled: !process.env.VITEST },
    imageService: "passthrough",
  }),
  trailingSlash: "never",
  // The site uses no sessions; opt out of the adapter's default KV-backed store.
  session: { driver: "null" },
  vite: {
    plugins: [tailwindcss()],
    build: {
      // Never inline processed <script> bundles into HTML: keep them as hashed /_astro/*.js files,
      // so the only inline script is the theme bootstrap whose hash the CSP pins (ADR 0002).
      // Returning undefined keeps Vite's default 4 KiB rule for everything else (e.g. CSS).
      assetsInlineLimit: (filePath) => (filePath.endsWith(".js") ? false : undefined),
    },
  },
});
