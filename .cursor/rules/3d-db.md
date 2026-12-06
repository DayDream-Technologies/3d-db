# 3d-db — keep the viewer in sync with the real database

## After schema changes (Supabase / Postgres)

When you apply DDL or change tables/columns in a connected database used by this project:

1. **Pick one** update path (in order of convenience):
   - Call the `set_schema` tool on the **`@3d-db/mcp`** server (bridge must be running, see [AGENT_INTEGRATION.md](public/docs/AGENT_INTEGRATION.md) Layer C), **or**
   - `POST` the full schema JSON to the local bridge: `http://127.0.0.1:4176/schema` (Layer B), **or**
   - Regenerate the canonical file `public/samples/live.json` and save it (Layer A: poll mode in the Import tab).

2. For **introspection**, use the same SQL as [public/docs/IMPORT_SUPABASE.md](public/docs/IMPORT_SUPABASE.md) or run:
   - `npx tsx scripts/introspect-supabase.ts > public/samples/live.json`  
   with `DATABASE_URL` set.

3. **Do not** stop after editing the DB; the 3d-db canvas only updates when the JSON (or bridge push) changes.

## References

- [AGENT_INTEGRATION.md](public/docs/AGENT_INTEGRATION.md) — all layers, `npx` bridge, MCP `~/.cursor/mcp.json` example.
- [SCHEMA_FORMAT.md](public/docs/SCHEMA_FORMAT.md) — expected JSON.
