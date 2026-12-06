#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { startServer, type BridgeOptions } from "./server.js";

function findArg(
  name: string,
  argv: string[]
): { value: string | null; i: number } {
  const j = argv.indexOf(name);
  if (j < 0) return { value: null, i: -1 };
  return { value: argv[j + 1] ?? null, i: j };
}

async function postSchema(
  base: string,
  filePath: string
): Promise<void> {
  const text = readFileSync(resolve(filePath), "utf8");
  const url = `${base.replace(/\/$/, "")}/schema`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: text,
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`POST /schema ${res.status}: ${t}`);
  }
  console.log(`Pushed ${filePath} to ${url}`);
}

async function main() {
  const argv = process.argv.slice(2);
  const { value: mPath } = findArg("--mirror", argv);
  const pArg = findArg("-p", argv);
  const longPort = findArg("--port", argv);
  const portRaw = pArg.value ?? longPort.value;
  const port = portRaw != null ? Number(portRaw) : 4176;
  const hArg = findArg("--host", argv);
  const host = hArg.value ?? "127.0.0.1";
  const mirrorPath = mPath
    ? resolve(
        mPath
      )
    : null;
  const { value: bindBase } = findArg("--push-to", argv);
  const pushTo =
    bindBase?.replace(/\/$/, "") ?? "http://127.0.0.1:4176";

  const first = argv[0];
  if (first === "push") {
    const file = argv[1];
    if (!file) {
      console.error("Usage: 3d-db push <schema.json> [--push-to http://host:port]");
      process.exit(1);
    }
    await postSchema(pushTo, file);
    return;
  }

  const opts: BridgeOptions = {
    port: Number.isFinite(port) && port > 0 ? port : 4176,
    host,
    mirrorPath,
  };
  if (mPath) {
    console.log(`[3d-db] --mirror: ${opts.mirrorPath}`);
  }
  startServer(opts);
}

void main().catch((e) => {
  console.error(e);
  process.exit(1);
});
