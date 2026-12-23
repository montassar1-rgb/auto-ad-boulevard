// Runs after the Node build (`build:node`). Nitro's `node-middleware` output only exports a
// request handler; this writes the file that actually starts the server, in the plain
// `http.createServer(...).listen(...)` form that managed Node hosts detect at startup.
import { execSync } from "node:child_process";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const serverDir = resolve(".output/server");

// Identifies the build: served as /sayara-build.txt and printed at startup, so anyone can tell
// which version a host is really running.
let commit = "unknown";
try {
  commit = execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim() || commit;
} catch {
  // Hosts that build from an archive have no git history.
}
const buildStamp = `${commit} ${new Date().toISOString()}`;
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

// The server itself is CommonJS and takes `http` through require(): hosts that wrap the app
// patch that object to detect listen(), and ESM named imports of `node:http` bypass the patch.
const starterCjs = `"use strict";
const startedAt = Date.now();
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { pathToFileURL } = require("node:url");

console.log("[sayara] starting build ${buildStamp}, node", process.version, "PORT", process.env.PORT ?? "(unset)");

// Public backend address and publishable key, written at build time. Values set on the host win.
const envFile = path.join(__dirname, ".env");
if (fs.existsSync(envFile)) {
  try {
    process.loadEnvFile(envFile);
  } catch (error) {
    console.error("[sayara] Could not read", envFile, error);
  }
}

process.on("unhandledRejection", (error) => console.error("[unhandledRejection]", error));
process.on("uncaughtException", (error) => console.error("[uncaughtException]", error));

// The server listens first and loads the application afterwards, so a slow disk can never
// delay listen() past the host's startup deadline.
let handlerPromise;
const loadHandler = () => {
  handlerPromise ??= import(pathToFileURL(path.join(__dirname, "nitro.mjs")).href).then((mod) => mod.middleware);
  return handlerPromise;
};
const server = http.createServer((req, res) => {
  // Answered here, before the application loads, so it works even when the application fails.
  if (req.url === "/sayara-build.txt") {
    res.setHeader("content-type", "text/plain; charset=utf-8");
    res.setHeader("cache-control", "no-store");
    res.end("${buildStamp}\\n");
    return;
  }
  loadHandler()
    .then((handler) => handler(req, res))
    .catch((error) => {
      handlerPromise = undefined;
      console.error("[sayara] application failed to load", error);
      if (!res.headersSent) res.statusCode = 500;
      res.end("Erreur de demarrage du site.");
    });
});
const onListening = () => {
  console.log("[sayara] listening on", server.address(), "after", Date.now() - startedAt, "ms");
  loadHandler()
    .then(() => console.log("[sayara] application ready after", Date.now() - startedAt, "ms"))
    .catch((error) => {
      handlerPromise = undefined;
      console.error("[sayara] application failed to load", error);
    });
};

const rawPort = (process.env.NITRO_PORT ?? process.env.PORT ?? "").trim();
const host = process.env.NITRO_HOST || process.env.HOST;
if (/^\\d+$/.test(rawPort)) {
  if (host) server.listen(Number(rawPort), host, onListening);
  else server.listen(Number(rawPort), onListening);
} else if (rawPort) {
  // Some hosts pass a socket or pipe path instead of a port number.
  server.listen(rawPort, onListening);
} else {
  server.listen(3000, onListening);
}

module.exports = server;
`;
writeFileSync(resolve(serverDir, "index.cjs"), starterCjs);

const starter = `import { createRequire } from "node:module";

// Same server as index.cjs, for hosts whose entry file must be server/index.mjs.
export default createRequire(import.meta.url)("./index.cjs");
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

// The node-middleware preset leaves the start command empty; hosts that read it get the same one
// as a plain Node server build.
const nitroJson = resolve(".output/nitro.json");
if (existsSync(nitroJson)) {
  const meta = JSON.parse(readFileSync(nitroJson, "utf8"));
  meta.commands = { ...meta.commands, preview: "node ./server/index.mjs" };
  writeFileSync(nitroJson, JSON.stringify(meta, null, 2) + "\n");
}
console.log("[node-entry] .output/server/index.mjs now starts the server.");
