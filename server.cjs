"use strict";
// Root entry for managed Node hosts that start an app by require()-ing one file from the
// repository root. It only hands over to the server written by `npm run build:node`.
const fs = require("node:fs");
const path = require("node:path");

const built = path.join(__dirname, ".output", "server", "index.cjs");
if (!fs.existsSync(built)) {
  console.error("[sayara] " + built + " is missing: run `npm run build:node` before starting.");
  process.exit(1);
}
module.exports = require(built);
