# Agent integration (Cursor, Claude Code, and any DB)

This app can stay in sync with a real database you reach through an agent (Supabase MCP, Postgres, shell, etc.). There are **three layers**; use whichever fits your workflow.

| Layer | What you get | When to use |
|--------|----------------|-------------|
| **A — Live JSON** | The viewer **polls** a URL (e.g. `public/samples/live.json` or any static URL) and re-imports when the file body changes. | You already have an agent with file or shell; no local server. |
| **B — Local bridge** | A tiny **Node** server: `POST /schema`, `GET /events` (SSE), and a **two-way** queue: viewer → `POST /pending-ddl`, agent → `GET /pending-ddl` and runs SQL, then re-pushes schema. | You want **near real-time** push and optional **DDL handoff** without the agent writing the repo. |
| **C — MCP server** | The **`@3d-db/mcp`** package gives tools like `set_schema` and `get_pending_ddl` that talk to the same bridge. | You want a **first-class** tool surface in Cursor or Claude. |

- **Out of scope:** A hosted/public bridge. Run the bridge on **localhost** only; auth is a separate design.
- **Data model:** This project syncs **schema** (and optional embedded queries in JSON), not row contents.

## Layer A — Polling a JSON file (ships with the app)

1. **Canonical file for local dev**  
   Target [`public/samples/live.json`](../samples/live.json) (or any path your static server can serve). It must follow [SCHEMA_FORMAT.md](./SCHEMA_FORMAT.md).

2. **Viewer**  
   **Import** tab → **Live** → **Poll JSON URL**. Default: `/samples/live.json`. Adjust **Interval** (2s in dev, 10s+ on slow hosts).

3. **Agent workflow**  
   After any change to the database, regenerate JSON and **overwrite** that file (or deploy it to the same URL the viewer polls). Hash-based polling avoids re-imports when nothing changed.

### Introspect scripts (shell / Node)

- `scripts/introspect-postgres.sh` — `psql` + `scripts/introspect-pg.sql` (same idea as [IMPORT_SUPABASE.md](./IMPORT_SUPABASE.md)).
- `scripts/introspect-supabase.ts` — same query via the `pg` client (set `DATABASE_URL`).

```bash
# One-line file update (from repo root, after `npm i`)
npx tsx scripts/introspect-supabase.ts > public/samples/live.json
```

## Layer B — `3d-db-bridge` (HTTP + SSE)

**Build once** (from repo root):

```bash
npm run build:tools
```

**Run** the server (default `http://127.0.0.1:4176`):

```bash
node tools/3d-db-bridge/dist/cli.js serve
```

Optional: mirror every accepted schema to the repo for Layer A (same content as a push):

```bash
node tools/3d-db-bridge/dist/cli.js serve --mirror ./public/samples/live.json
```

### HTTP API (localhost)

| Method & path | Purpose |
|----------------|---------|
| `GET /health` | Liveness. |
| `GET /schema` | Last JSON snapshot (string body). |
| `POST /schema` | `Content-Type: application/json` — full schema file body. |
| `GET /events` | **SSE** — on each `POST /schema`, clients get `data: {"type":"update","text":"..."}`. |
| `GET /pending-ddl` | List `{ pending: [ { id, sql, dialect, createdAt } ] }`. |
| `POST /pending-ddl` | Body `{"sql":"...","dialect":"postgres"}` — viewer queues a DDL request; returns `{"id":"…"}`. |
| `POST /resolve-ddl` | Body `{"id":"…","ok":true}` — remove from queue after the agent ran SQL. |

**Shorthand push** (bridge must be running):

```bash
node tools/3d-db-bridge/dist/cli.js push path/to/schema.json
# optional
node tools/3d-db-bridge/dist/cli.js push ./schema.json --push-to http://127.0.0.1:5000
```

**Viewer**  
**Import** → **Live** → **Local bridge (SSE)**. Set the **base URL** (no `/events`) to match the server, e.g. `http://127.0.0.1:4176`.

**Two-way DDL**  
If you have local edits in the **Table** tab, the viewer can post the generated diff to the bridge. Your agent then:

1. Polls or reads `GET /pending-ddl`.
2. Runs the `sql` on the real database (e.g. Supabase SQL editor or MCP).
3. Calls `POST /resolve-ddl` with the returned `id`, then re-introspects and `POST /schema` again to refresh everyone.

## Layer C — `@3d-db/mcp` (MCP on top of the bridge)

The bridge must be up; the MCP server calls it over **HTTP** (`GET /schema`, `POST /schema`, `GET/POST` pending/resolve as above). Set the base URL (default in code: `http://127.0.0.1:4176`):

```bash
export BRIDGE_URL=http://127.0.0.1:4176
```

**Tools (examples)**

| Tool | Role |
|------|------|
| `get_schema` | Read the current snapshot. |
| `set_schema` | `POST` a full object `{ schema: { … } }`. |
| `apply_diff` | Merge `added_tables` / `dropped_tables` / `altered_tables` and push. |
| `get_pending_ddl` | List queued viewer DDL. |
| `resolve_ddl` | `{ id, ok? }` after apply. |
| `introspect_supabase` | `connectionString` to Postgres; returns one JSON line (same as Layer A query). |

### Cursor MCP (`~/.cursor/mcp.json`)

```jsonc
{
  "mcpServers": {
    "3d-db": {
      "command": "npx",
      "args": ["-y", "@3d-db/mcp"],
      "env": { "BRIDGE_URL": "http://127.0.0.1:4176" }
    }
  }
}
```

If you work from a clone and haven’t published the package, use `node` with `tools/3d-db-mcp/dist/main.js` (after `npm run build:tools`) or keep `npx` pointed at the workspace.

### Claude Code / Desktop (`claude_desktop_config.json` or project equivalent)

```jsonc
{
  "mcpServers": {
    "3d-db": {
      "command": "npx",
      "args": ["-y", "@3d-db/mcp"],
      "env": { "BRIDGE_URL": "http://127.0.0.1:4176" }
    }
  }
}
```

## Copy-pastable system prompts (rule snippets)

### Cursor (also available as a project rule: `.cursor/rules/3d-db.md`)

> After you change the database schema in this repo’s Supabase/Postgres, run the introspection from [IMPORT_SUPABASE.md](./IMPORT_SUPABASE.md) (or `npx tsx scripts/introspect-supabase.ts`) and either overwrite `public/samples/live.json` **or** `POST` the result to the local 3d-db bridge, **or** call the `set_schema` MCP tool. The 3d-db viewer must see the new JSON.

### Claude Code (e.g. `CLAUDE.md`)

> Same as above: keep the 3d-db layout in sync by writing `public/samples/live.json` or using the 3d-db bridge / MCP `set_schema` after DDL.

## End-to-end: Supabase + Cursor (example)

1. Get `DATABASE_URL` (pooler or direct).
2. `npx tsx scripts/introspect-supabase.ts > public/samples/live.json` **or** start the bridge and `push` a JSON file.
3. In the app: **Live** mode **poll** (Layer A) or **bridge** (Layer B) as above.
4. For DDL from the app’s **Table** tab, use **Request agent apply** with the bridge running, then have the agent consume `get_pending_ddl` / `resolve_ddl` (or the HTTP endpoints) and re-push the schema.
