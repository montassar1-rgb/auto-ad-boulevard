// Runs after the Node build (`build:node`). Nitro's `node-middleware` output only exports a
// request handler; this writes the file that actually starts the server, in the plain
// `http.createServer(...).listen(...)` form that managed Node hosts detect at startup.
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const serverDir = resolve(".output/server");
const builtEntry = resolve(serverDir, "index.mjs");
const handlerFile = resolve(serverDir, "nitro.mjs");

if (!existsSync(builtEntry)) {
  console.error("[node-entry] .output/server/index.mjs is missing: the Node build did not run.");
  process.exit(1);
}
if (!readFileSync(builtEntry, "utf8").includes("middleware")) {
  console.error("[node-entry] The build is not a node-middleware build; nothing was changed.");
  process.exit(1);
}

renameSync(builtEntry, handlerFile);

const starter = `import { existsSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { middleware } from "./nitro.mjs";

// Public backend address and publishable key, written at build time. Values set on the host win.
const envFile = fileURLToPath(new URL("./.env", import.meta.url));
if (existsSync(envFile)) {
  try {
    process.loadEnvFile(envFile);
  } catch (error) {
    console.error("[sayara] Could not read", envFile, error);
  }
}

process.on("unhandledRejection", (error) => console.error("[unhandledRejection]", error));
process.on("uncaughtException", (error) => console.error("[uncaughtException]", error));

const rawPort = (process.env.NITRO_PORT ?? process.env.PORT ?? "").trim();
const host = process.env.NITRO_HOST || process.env.HOST;
const server = createServer(middleware);
const onListening = () => console.log("[sayara] listening on", server.address());

if (/^\\d+$/.test(rawPort)) {
  if (host) server.listen(Number(rawPort), host, onListening);
  else server.listen(Number(rawPort), onListening);
} else if (rawPort) {
  // Some hosts pass a socket or pipe path instead of a port number.
  server.listen(rawPort, onListening);
} else {
  server.listen(3000, onListening);
}

export default server;
`;
writeFileSync(builtEntry, starter);

// Only these two public values are copied; nothing private ever goes into the build output.
const publicKeys = ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"];
const fromFile = {};
if (existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (match?.[1]) fromFile[match[1]] = (match[2] ?? "").replace(/^(["'])(.*)\1$/, "$2");
  }
}
const lines = [];
for (const key of publicKeys) {
  const value = process.env[key] ?? fromFile[key] ?? process.env[`VITE_${key}`] ?? fromFile[`VITE_${key}`];
  if (value) lines.push(`${key}=${JSON.stringify(value)}`);
  else console.warn(`[node-entry] ${key} is not set: set it on the host.`);
}
writeFileSync(resolve(serverDir, ".env"), lines.join("\n") + "\n");
console.log("[node-entry] .output/server/index.mjs now starts the server.");
