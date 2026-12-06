# Agent integration (Cursor, Claude Code, and any DB)

Connect an AI tool with the published MCP server, or keep this repo's viewer in sync by polling a schema JSON file.

- **Out of scope:** A hosted/public bridge. This repository does not ship `tools/3d-db-bridge` or `@3d-db/mcp`.
- **Data model:** This project syncs **schema** (and optional embedded queries in JSON), not row contents.

## Published MCP server

The supported AI integration is [`mcp-server/README.md`](https://github.com/DayDream-Technologies/3d-db/blob/main/mcp-server/README.md) (`@daydream-technologies/3d-db-mcp`). It bundles the visualizer. No clone or dev server is required.

```bash
npx --yes --package @daydream-technologies/3d-db-mcp 3d-db-mcp setup
```

Restart the AI tool, then ask it to load a schema. Tool reference:

| Tool | Role |
|------|------|
| `load_schema` | Replace the current schema from JSON or SQL DDL. |
| `preview_schema_proposal` | Preview a proposed schema without replacing the accepted baseline. |
| `highlight_query` | Dim unrelated tables and draw the join path for a SQL query. |
| `get_schema` | Read the current schema back from the visualizer. |

Full setup for Claude Desktop, Claude Code, Cursor, Windsurf, and VS Code: [mcp-server/README.md](https://github.com/DayDream-Technologies/3d-db/blob/main/mcp-server/README.md).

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

## Copy-pastable system prompts (rule snippets)

### Cursor (also available as a project rule: `.cursor/rules/3d-db.md`)

> After you change the database schema in this repo’s Supabase/Postgres, run the introspection from [IMPORT_SUPABASE.md](./IMPORT_SUPABASE.md) (or `npx tsx scripts/introspect-supabase.ts`) and overwrite `public/samples/live.json`. The 3d-db viewer must see the new JSON. For AI-tool setup, follow `mcp-server/README.md`.

### Claude Code (e.g. `CLAUDE.md`)

> Same as above: keep the 3d-db layout in sync by writing `public/samples/live.json` after DDL. AI tool integration is the MCP server described in `mcp-server/README.md`.

## End-to-end: Supabase + Cursor (example)

1. Get `DATABASE_URL` (pooler or direct).
2. `npx tsx scripts/introspect-supabase.ts > public/samples/live.json`.
3. In the app: **Import** → **Live** → **Poll JSON URL**.
4. To drive the visualizer from an AI tool, install `@daydream-technologies/3d-db-mcp` and use `load_schema` (see [mcp-server/README.md](https://github.com/DayDream-Technologies/3d-db/blob/main/mcp-server/README.md)).
