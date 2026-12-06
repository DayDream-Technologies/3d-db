# 3d-db — database schema ↔ viewer

When you change the **Postgres / Supabase** schema for this project, keep the **3d-db** viewer in sync with the real database.

## After any schema / DDL change

1. Re-run the introspection from [public/docs/IMPORT_SUPABASE.md](public/docs/IMPORT_SUPABASE.md) (or `npx tsx scripts/introspect-supabase.ts` with `DATABASE_URL` set).
2. Overwrite **`public/samples/live.json`** with the new JSON.

The viewer only updates when it sees new JSON (poll or file refresh), not from DB changes alone.

## AI tools

Schema load, preview, and query highlight go through the MCP server in [`mcp-server/`](mcp-server/). Setup and tool reference: [mcp-server/README.md](mcp-server/README.md).
