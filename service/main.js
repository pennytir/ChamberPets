// Copyright (c) 2026 Penelope Rose. MIT License.

import { startHealthService } from "../src/health.mjs";

const port = Number(process.env.OPENCHAMBER_SERVICE_PORT);
const token = process.env.OPENCHAMBER_SERVICE_TOKEN ?? "";
if (!Number.isInteger(port) || port < 1 || token.length < 1) {
  console.error("OPENCHAMBER_SERVICE_PORT and OPENCHAMBER_SERVICE_TOKEN are required");
  process.exit(1);
}

const server = startHealthService({ port, token, dataDir: process.env.OPENCHAMBER_SERVICE_DATA_DIR ?? "" });
server.on("error", () => {
  process.exit(1);
});
