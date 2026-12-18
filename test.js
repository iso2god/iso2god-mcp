#!/usr/bin/env node
/** Smoke test: spawn server.js, run MCP handshake + tool calls over stdio. */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dir = path.dirname(fileURLToPath(import.meta.url));
const child = spawn(process.execPath, [path.join(dir, "server.js")], {
  stdio: ["pipe", "pipe", "inherit"],
});

const requests = [
  { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test", version: "0" } } },
  { jsonrpc: "2.0", method: "notifications/initialized" },
  { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
  { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "iso2god_overview", arguments: {} } },
  { jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "god_folder_layout", arguments: { title_id: "4d5307e6" } } },
  { jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "god_folder_layout", arguments: { title_id: "XYZ" } } },
  { jsonrpc: "2.0", id: 6, method: "ping", params: {} },
];

let buffer = "";
const responses = new Map();
child.stdout.on("data", (chunk) => {
  buffer += chunk.toString();
  let idx;
  while ((idx = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, idx).trim();
    buffer = buffer.slice(idx + 1);
    if (line) {
      const msg = JSON.parse(line);
      responses.set(msg.id, msg);
    }
  }
});

for (const r of requests) child.stdin.write(JSON.stringify(r) + "\n");
child.stdin.end();

await new Promise((resolve) => child.on("close", resolve));

function check(label, cond) {
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}`);
  if (!cond) process.exitCode = 1;
}

check("initialize returns serverInfo iso2god-mcp", responses.get(1)?.result?.serverInfo?.name === "iso2god-mcp");
check("initialize negotiates protocol 2024-11-05", responses.get(1)?.result?.protocolVersion === "2024-11-05");
check("tools/list returns 4 tools", responses.get(2)?.result?.tools?.length === 4);
check("overview mentions iso2god.org", responses.get(3)?.result?.content?.[0]?.text?.includes("https://iso2god.org/"));
check("folder layout uppercases Title ID", responses.get(4)?.result?.content?.[0]?.text?.includes("4D5307E6/"));
check("invalid Title ID flagged isError", responses.get(5)?.result?.isError === true);
check("ping responds", JSON.stringify(responses.get(6)?.result) === "{}");

console.log(process.exitCode ? "\nSome tests FAILED" : "\nAll tests passed");
