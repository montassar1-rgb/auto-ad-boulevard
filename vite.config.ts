// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const nodePreset = process.env["NITRO_PRESET"];
const useNodeBuild = nodePreset === "node-server" || nodePreset === "node-middleware";
// `serveStatic` is a Nitro option the wrapper's type does not list; without it the
// node-middleware build answers 404 for /assets, robots.txt and the favicon.
const nodeNitro = { preset: nodePreset ?? "node-server", serveStatic: true };

import { apiContractPlugin } from "./scripts/api-contract";
import path from "node:path";

// React Email's HTML parser needs the hoisted entities 4.5.0; the root is matched exactly so
// deeper imports of newer copies keep resolving on their own.
const entitiesDir = path.resolve(import.meta.dirname, "node_modules/entities");
const entitiesAlias = [
  { find: "entities/lib/decode.js", replacement: path.join(entitiesDir, "lib/decode.js") },
  { find: "entities/lib/encode.js", replacement: path.join(entitiesDir, "lib/encode.js") },
  { find: /^entities$/, replacement: entitiesDir },
];

export default defineConfig({
  vite: { plugins: [apiContractPlugin()], resolve: { alias: entitiesAlias } },
  // The separate Node build opts in explicitly; Lovable keeps its Cloudflare preset.
  ...(useNodeBuild ? { nitro: nodeNitro } : {}),
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
