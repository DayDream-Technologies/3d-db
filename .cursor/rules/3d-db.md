# 3d-db — keep the viewer in sync with the real database

## After schema changes (Supabase / Postgres)

When you apply DDL or change tables/columns in a connected database used by this project:

1. Re-run the introspection from [public/docs/IMPORT_SUPABASE.md](public/docs/IMPORT_SUPABASE.md), or run:
   - `npx tsx scripts/introspect-supabase.ts > public/samples/live.json`
   with `DATABASE_URL` set.
2. Save that JSON as `public/samples/live.json` so poll mode in the Import tab picks it up.

Do not stop after editing the DB. The 3d-db canvas only updates when the JSON changes.

## AI tools

Setup and the MCP tool reference live in [mcp-server/README.md](mcp-server/README.md).

## References

- [SCHEMA_FORMAT.md](public/docs/SCHEMA_FORMAT.md) — expected JSON.
- [mcp-server/README.md](mcp-server/README.md) — published MCP server.
