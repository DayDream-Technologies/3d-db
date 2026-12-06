# 3d-db — database schema ↔ viewer (Claude Code)

When you change the **Postgres / Supabase** schema for this project, keep the **3d-db** viewer in sync with the real database.

## After any schema / DDL change

1. Re-run the introspection from [public/docs/IMPORT_SUPABASE.md](public/docs/IMPORT_SUPABASE.md) (or `npx tsx scripts/introspect-supabase.ts` with `DATABASE_URL` set).
2. Then **one of**:
   - Overwrite **`public/samples/live.json`** with the new JSON, **or**
   - With the [local bridge](public/docs/AGENT_INTEGRATION.md) running: `POST` that JSON to `http://127.0.0.1:4176/schema`, **or**
   - Use the **`set_schema` MCP** tool (bridge must be running) if `@3d-db/mcp` is installed.

The viewer only updates when it sees new JSON (poll, SSE push, or file refresh), not from DB changes alone.

## More detail

See **[public/docs/AGENT_INTEGRATION.md](public/docs/AGENT_INTEGRATION.md)** (Layer A: poll file, Layer B: bridge, Layer C: MCP).
