import * as http from "node:http";
import * as fs from "node:fs";
import { randomUUID } from "node:crypto";
import { assertSchemaJsonText } from "./validate.js";

export type BridgeOptions = {
  port: number;
  host: string;
  /** If set, write the same JSON as POST /schema to this file */
  mirrorPath: string | null;
};

type SseClient = { res: http.ServerResponse };
type LiveMsg = { type: "update"; text: string };

const cors = (res: http.ServerResponse) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
};

const json = (res: http.ServerResponse, code: number, body: unknown) => {
  cors(res);
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.writeHead(code);
  res.end(JSON.stringify(body));
};

const readBody = (req: http.IncomingMessage): Promise<string> =>
  new Promise((resolve, reject) => {
    const ch: Buffer[] = [];
    req.on("data", (c) => ch.push(c as Buffer));
    req.on("end", () => resolve(Buffer.concat(ch).toString("utf8")));
    req.on("error", reject);
  });

export function createBridgeState() {
  let lastText: string = '{"name":"empty","tables":[]}';
  const clients = new Set<SseClient>();
  const pending: { id: string; sql: string; dialect: string; createdAt: string }[] =
    [];

  const broadcast = (msg: LiveMsg) => {
    const data = `data: ${JSON.stringify(msg)}\n\n`;
    for (const { res } of clients) {
      res.write(data);
    }
  };

  const setSchema = (raw: string, opts: { mirrorPath: string | null }) => {
    const { text } = assertSchemaJsonText(raw);
    lastText = text;
    if (opts.mirrorPath) {
      fs.writeFileSync(opts.mirrorPath, lastText + "\n", "utf8");
    }
    broadcast({ type: "update", text: lastText });
  };

  return {
    get lastText() {
      return lastText;
    },
    setSchema,
    addSse: (res: http.ServerResponse) => {
      clients.add({ res });
    },
    removeSse: (res: http.ServerResponse) => {
      for (const c of clients) {
        if (c.res === res) clients.delete(c);
      }
    },
    get pending() {
      return pending;
    },
    addPending: (sql: string, dialect: string) => {
      const id = randomUUID();
      const createdAt = new Date().toISOString();
      pending.push({ id, sql, dialect, createdAt });
      return { id };
    },
    resolveOne: (id: string) => {
      const i = pending.findIndex((p) => p.id === id);
      if (i >= 0) pending.splice(i, 1);
    },
    clients,
  };
}

export function startServer(opts: BridgeOptions): http.Server {
  const state = createBridgeState();
  // Prime state from mirror if it exists
  if (opts.mirrorPath && fs.existsSync(opts.mirrorPath)) {
    try {
      const t = fs.readFileSync(opts.mirrorPath, "utf8");
      if (t.trim()) state.setSchema(t, { mirrorPath: null });
    } catch {
      /* keep default */
    }
  }

  const server = http.createServer(async (req, res) => {
    if (!req.url) {
      res.writeHead(400);
      res.end();
      return;
    }
    const u = new URL(req.url, "http://localhost");

    if (req.method === "OPTIONS") {
      cors(res);
      res.writeHead(204);
      res.end();
      return;
    }

    if (u.pathname === "/health" && req.method === "GET") {
      return json(res, 200, { ok: true });
    }

    if (u.pathname === "/schema" && req.method === "GET") {
      cors(res);
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.writeHead(200);
      res.end(state.lastText);
      return;
    }

    if (u.pathname === "/schema" && req.method === "POST") {
      try {
        const body = await readBody(req);
        state.setSchema(body, { mirrorPath: opts.mirrorPath });
        return json(res, 200, { ok: true, bytes: state.lastText.length });
      } catch (e) {
        return json(res, 400, {
          ok: false,
          error: e instanceof Error ? e.message : String(e),
        });
      }
    }

    if (u.pathname === "/events" && req.method === "GET") {
      cors(res);
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });
      // Initial ping so EventSource opens
      res.write(":ok\n\n");
      state.addSse(res);
      // Send current snapshot
      res.write(
        `data: ${JSON.stringify({ type: "update", text: state.lastText })}\n\n`
      );
      const onClose = () => {
        state.removeSse(res);
        res.off("close", onClose);
      };
      res.on("close", onClose);
      return;
    }

    if (u.pathname === "/pending-ddl" && req.method === "GET") {
      return json(res, 200, { pending: state.pending });
    }

    if (u.pathname === "/pending-ddl" && req.method === "POST") {
      try {
        const body = (await readBody(req)) as string;
        const o = JSON.parse(body) as { sql?: string; dialect?: string };
        if (typeof o.sql !== "string" || !o.sql.trim()) {
          return json(res, 400, { ok: false, error: "Missing 'sql' string" });
        }
        const dialect = typeof o.dialect === "string" ? o.dialect : "postgres";
        const { id } = state.addPending(o.sql, dialect);
        return json(res, 200, { ok: true, id });
      } catch (e) {
        return json(res, 400, {
          ok: false,
          error: e instanceof Error ? e.message : String(e),
        });
      }
    }

    if (u.pathname === "/resolve-ddl" && req.method === "POST") {
      try {
        const body = (await readBody(req)) as string;
        const o = JSON.parse(body) as { id?: string; ok?: boolean };
        if (typeof o.id !== "string") {
          return json(res, 400, { ok: false, error: "Missing 'id'" });
        }
        if (o.ok) state.resolveOne(o.id);
        return json(res, 200, { ok: true });
      } catch (e) {
        return json(res, 400, {
          ok: false,
          error: e instanceof Error ? e.message : String(e),
        });
      }
    }

    cors(res);
    res.writeHead(404);
    res.end("Not found");
  });

  server.listen(opts.port, opts.host, () => {
    console.log(
      `[3d-db] listening on http://${opts.host}:${opts.port}  (GET /schema POST /schema GET /events …)`
    );
  });

  return server;
}
