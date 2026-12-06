---
name: 3d-db-visualizer
description: >-
  Visualize a database schema in 3D from any repository using the published
  @daydream-technologies/3d-db-mcp server. Use when the user asks to visualize
  a schema, load tables into 3D, preview a migration, highlight a SQL query,
  or keep a 3D view in sync after DDL. Do not clone the 3d-db repository.
version: "1.0.0"
---

# 3D database visualizer

Show this project's schema in a localhost 3D view. The visualizer is the npm package `@daydream-technologies/3d-db-mcp`. Do not clone `https://github.com/DayDream-Technologies/3d-db`. Do not run that repo's dev server. Do not add rule or skill files to the user's repository. Install the MCP server, then call its tools.

The server does not connect to a database and does not store credentials. Read the schema with whatever database access this project already has, then pass JSON or SQL DDL to the server.

Package: https://www.npmjs.com/package/@daydream-technologies/3d-db-mcp

## Prerequisites

- Node.js 18 or later (`node --version`).
- One of: Claude Desktop, Claude Code, Cursor, Windsurf, or VS Code with GitHub Copilot, Cline, or Continue.
- A way to read the schema: an existing database MCP, `psql`, a connection string, or SQL files in the repo.

## Install

Run once in a terminal:

```bash
npx --yes --package @daydream-technologies/3d-db-mcp 3d-db-mcp setup
```

That command adds a `3d-db` MCP entry for Claude Desktop, Claude Code, Cursor, and Windsurf when those apps are installed. Restart the AI tool, then ask it to load the schema. A browser tab opens on localhost.

VS Code is not patched by `setup`. Add `.vscode/mcp.json` in the project:

```json
{
  "servers": {
    "3d-db": {
      "type": "stdio",
      "command": "npx",
      "args": ["--yes", "--package", "@daydream-technologies/3d-db-mcp", "3d-db-mcp"]
    }
  }
}
```

If `setup` skips a tool, paste the same command into that tool's config. Add only the `"3d-db"` entry when other servers are already present.

| Tool | File |
|------|------|
| Cursor | `~/.cursor/mcp.json` (Windows: `%USERPROFILE%\.cursor\mcp.json`) |
| Claude Desktop | Windows: `%APPDATA%\Claude\claude_desktop_config.json`. macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`. Linux: `~/.config/Claude/claude_desktop_config.json` |
| Claude Code | `~/.claude/settings.json` |
| Windsurf | `~/.codeium/windsurf/mcp_config.json` |

Cursor, Claude Desktop, Claude Code, and Windsurf use `mcpServers`:

```json
{
  "mcpServers": {
    "3d-db": {
      "command": "npx",
      "args": ["--yes", "--package", "@daydream-technologies/3d-db-mcp", "3d-db-mcp"]
    }
  }
}
```

Restart the tool after editing the file. You do not start the server yourself. The editor starts it when the MCP connection is enabled. The server binds to `127.0.0.1` (port starting at 4242), opens `http://localhost:<port>?token=<token>`, and exits when the AI session ends. Stdout is the MCP protocol, so the URL is not printed.

## Tools

The browser tab must stay open. It is the visualizer.

| Tool | Arguments | What it does |
|------|-----------|--------------|
| `load_schema` | `schema_text`: JSON string or SQL `CREATE TABLE` text | Replaces the schema on screen. Returns as soon as the message is sent. It does not prove the diagram has columns. |
| `preview_schema_proposal` | `schema_text`: JSON string only | Preview. The accepted baseline stays until the user clicks **Accept** or **Dismiss** in the **Agent** tab. Does not run SQL on the real database. |
| `highlight_query` | `sql`: one `SELECT` | Dims tables the query does not touch and draws the join path. Confirmation is on the **Query** tab (`Tables:` and `Joins:`). |
| `get_schema` | none | Reads tables, columns, relationships, row counts, and optimization tips from the open viewer. While a proposal is open, this returns the proposal, not the accepted baseline. |

Example prompts:

- "Load my database schema into the 3D visualizer"
- "Preview this migration in 3D before I apply it"
- "Show me how this query touches the database"
- "What does my schema look like right now? Any issues?"

Use `load_schema` when the picture should match the database now. Use `preview_schema_proposal` when the change is a suggestion the person should review first.

## Schema JSON

`load_schema` accepts this JSON or PostgreSQL-style `CREATE TABLE` SQL. `preview_schema_proposal` accepts JSON only.

```json
{
  "name": "Demo",
  "tables": [
    {
      "name": "users",
      "rowCount": 100,
      "columns": [
        { "name": "id", "type": "int", "primaryKey": true },
        { "name": "email", "type": "text", "nullable": false, "indexed": true }
      ]
    },
    {
      "name": "posts",
      "rowCount": 5000,
      "columns": [
        { "name": "id", "type": "int", "primaryKey": true },
        {
          "name": "user_id",
          "type": "int",
          "foreignKey": { "table": "users", "column": "id" },
          "indexed": true
        }
      ]
    }
  ]
}
```

- Root `name` is optional. `tables` is required.
- Each table needs `name` and `columns`. `rowCount` only changes box size. Omit it if unknown.
- Each column needs `name` and `type`. `foreignKey` is `{ "table": "...", "column": "..." }`. There is no separate edges list.
- `nullable` defaults to true when omitted. A primary key is not null.
- `indexed: false` on a foreign key can surface an index tip.
- Type labels are compared case-insensitively (`INTEGER` and `integer` match). SQL DDL loads report lowercase types (`integer`, `text`, `timestamptz`).

Send every table, not a partial diff. Copy `rowCount`, `primaryKey`, `nullable`, `indexed`, and `foreignKey` for tables you are not changing. Dropping `rowCount` or `indexed` marks those tables modified.

SQL DDL example for `load_schema`:

```sql
CREATE TABLE users (
  id integer PRIMARY KEY,
  email text NOT NULL
);

CREATE TABLE posts (
  id integer PRIMARY KEY,
  user_id integer REFERENCES users (id)
);
```

Field reference: https://github.com/DayDream-Technologies/3d-db/blob/main/docs/SCHEMA_FORMAT.md

## Postgres or Supabase snapshot

Run this in the Supabase SQL editor, `psql`, or any Postgres client. It returns one text cell. Pass that string to `load_schema`. Replace both `'public'` filters if the tables live in another schema.

`row_count` comes from `pg_stat_user_tables.n_live_tup`, not `COUNT(*)`. The `indexed` flag is a text match on `pg_indexes` and can be noisy; drop those keys if the tips look wrong.

```sql
WITH cols AS (
  SELECT
    c.table_name,
    json_agg(
      json_build_object(
        'name', c.column_name,
        'type', c.data_type,
        'nullable', c.is_nullable = 'YES',
        'primaryKey', EXISTS (
          SELECT 1 FROM information_schema.table_constraints tc
          JOIN information_schema.key_column_usage kcu
            ON tc.constraint_name = kcu.constraint_name
           AND tc.table_schema = kcu.table_schema
          WHERE tc.table_schema = c.table_schema
            AND tc.table_name = c.table_name
            AND tc.constraint_type = 'PRIMARY KEY'
            AND kcu.column_name = c.column_name
        ),
        'foreignKey', (
          SELECT json_build_object(
            'table', ccu.table_name,
            'column', ccu.column_name
          )
          FROM information_schema.table_constraints tc
          JOIN information_schema.key_column_usage kcu
            ON tc.constraint_name = kcu.constraint_name
           AND tc.table_schema = kcu.table_schema
          JOIN information_schema.constraint_column_usage ccu
            ON ccu.constraint_name = tc.constraint_name
           AND ccu.table_schema = tc.table_schema
          WHERE tc.constraint_type = 'FOREIGN KEY'
            AND tc.table_schema = c.table_schema
            AND tc.table_name = c.table_name
            AND kcu.column_name = c.column_name
          LIMIT 1
        ),
        'indexed', EXISTS (
          SELECT 1 FROM pg_indexes i
          WHERE i.schemaname = c.table_schema
            AND i.tablename = c.table_name
            AND i.indexdef ILIKE '%' || quote_ident(c.column_name) || '%'
        )
      ) ORDER BY c.ordinal_position
    ) AS columns
  FROM information_schema.columns c
  WHERE c.table_schema = 'public'
  GROUP BY c.table_schema, c.table_name
),
counts AS (
  SELECT relname AS table_name, COALESCE(n_live_tup, 0)::bigint AS row_count
  FROM pg_stat_user_tables
  WHERE schemaname = 'public'
)
SELECT json_build_object(
  'name', current_database(),
  'tables', json_agg(
    json_build_object(
      'name', cols.table_name,
      'rowCount', COALESCE(counts.row_count, 0),
      'columns', cols.columns
    ) ORDER BY cols.table_name
  )
)::text AS paste_json
FROM cols
LEFT JOIN counts USING (table_name);
```

Other engines only need the JSON shape above. Import notes: [Postgres](https://github.com/DayDream-Technologies/3d-db/blob/main/docs/IMPORT_POSTGRES.md), [MySQL](https://github.com/DayDream-Technologies/3d-db/blob/main/docs/IMPORT_MYSQL.md), [MongoDB](https://github.com/DayDream-Technologies/3d-db/blob/main/docs/IMPORT_MONGODB.md).

## Workflows

### Load the current schema

1. Get a full snapshot (the query above, an ORM schema, or migration SQL).
2. Call `load_schema` with that JSON, or with SQL DDL.
3. Call `get_schema`. Confirm every table you sent has a non-empty `columns` array.
4. Tell the user the diagram is ready only after that check. `load_schema` success only means the message was sent.

### Preview a migration

1. Call `get_schema` when no proposal is active, or reuse the JSON you last loaded.
2. Copy every existing table unchanged, including `rowCount` and `indexed`. Change only the intended objects.
3. Call `preview_schema_proposal` with the full JSON, not a partial diff.
4. Tell the user the **Agent** tab is showing the preview. A clean add reads like `1 new · 0 modified · 0 removed`. Green is new. Amber means something you sent differs from the baseline.
5. Point them at **Export** if they want migration SQL. They should check dialect and any `DROP`.
6. Wait for **Accept** or **Dismiss**. Neither button runs SQL on the real database.

### Highlight a query

Call `highlight_query` with one `SELECT`. The tool does not switch sidebar tabs. Read the **Query** tab for `Tables:` and `Joins:`.

## Troubleshooting

| Symptom | What to do |
|---------|------------|
| The agent has no 3d-db tools | Check the config path and key (`mcpServers` vs `servers` for VS Code). Restart the editor. |
| The browser did not open | Confirm `3d-db` is running in the editor's MCP panel and that a browser may open localhost links. The URL is not printed on stdout. |
| `get_schema` times out or says no tab is connected | The visualizer tab was closed. Call `load_schema` again. |
| The schema looks empty | The text was not JSON with a `tables` array and was not `CREATE TABLE` SQL. |
| Tables appear but every `columns` array is empty | The installed package is 0.1.0, which drops columns from DDL. Call `load_schema` with JSON, or upgrade the package. |
| A proposal marks every existing table modified | You dropped `rowCount` or `indexed`, or you changed type text. Copy those fields from `get_schema`. Current packages compare types case-insensitively and treat a primary key as not null. Package 0.1.2 did not. |

Server overview: https://github.com/DayDream-Technologies/3d-db/blob/main/mcp-server/README.md
