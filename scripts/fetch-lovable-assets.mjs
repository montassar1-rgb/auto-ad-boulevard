// Runs before the Node build (`build:node`). Images uploaded in Lovable are not in this
// repository: src/assets/**/*.asset.json only points at /__l5e/..., a path that exists on
// Lovable's hosting alone. This copies them into public/ so any host can serve them.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const origin = process.env.LOVABLE_ASSET_ORIGIN ?? "https://auto-ad-boulevard.lovable.app";
const pointers = readdirSync("src/assets", { recursive: true })
  .map(String)
  .filter((name) => name.endsWith(".asset.json"))
  .map((name) => JSON.parse(readFileSync(join("src/assets", name), "utf8")));

async function download(asset) {
  const target = resolve("public", asset.url.replace(/^\/+/, ""));
  if (existsSync(target) && statSync(target).size === asset.size) return "kept";
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(origin + asset.url, { signal: AbortSignal.timeout(20000) });
      const type = response.headers.get("content-type") ?? "";
      if (!response.ok || !type.startsWith("image/")) throw new Error(`${response.status} ${type}`);
      const body = Buffer.from(await response.arrayBuffer());
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, body);
      return "downloaded";
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`${asset.original_filename}: ${lastError?.message}`);
}

const queue = [...pointers];
const counts = { kept: 0, downloaded: 0 };
const failures = [];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let asset = queue.shift(); asset; asset = queue.shift()) {
      try {
        counts[await download(asset)] += 1;
      } catch (error) {
        failures.push(error.message);
      }
    }
  }),
);
console.log(`[lovable-assets] ${counts.downloaded} downloaded, ${counts.kept} already present.`);
if (failures.length) {
  console.error(`[lovable-assets] ${failures.length} image(s) could not be copied from ${origin}:\n  ${failures.join("\n  ")}`);
  process.exit(1);
}
