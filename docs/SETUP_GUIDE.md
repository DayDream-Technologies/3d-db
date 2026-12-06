# Set up 3d-db in your own repository

This guide is for a project that already has a database. You do not clone the [3d-db](https://github.com/DayDream-Technologies/3d-db) repository. You install the published MCP server, then optionally add a Cursor rule and a Cursor skill so agents keep a 3D schema view in sync with your database.

The visualizer shows tables, columns, foreign keys, and optional row counts. It does not read or write row data, and it does not store database credentials. Your AI tool talks to the database; 3d-db only receives schema text (JSON or SQL DDL) and draws it.

Package: [`@daydream-technologies/3d-db-mcp`](https://www.npmjs.com/package/@daydream-technologies/3d-db-mcp)

---

## 1. Prerequisites

- **Node.js 18 or later.** Check with `node --version`.
- **One AI tool** that can run an MCP server over stdio:
  - Claude Desktop
  - Claude Code
  - Cursor
  - Windsurf
  - VS Code with GitHub Copilot, Cline, or Continue
- **A way for that tool to read your schema.** Examples: a Supabase or Postgres MCP you already configured, `psql`, a connection string the agent can use, or a SQL file in the repo. 3d-db does not connect to the database itself.

---

## 2. Quick start

Run this once in a terminal:

```bash
npx --yes --package @daydream-technologies/3d-db-mcp 3d-db-mcp setup
```

The command looks for Claude Desktop, Claude Code, Cursor, and Windsurf. For each one it finds, it adds a `3d-db` MCP server entry (or reports that the entry is already there). Tools that are not installed are skipped.

Restart the AI tool so it loads the new server. Then ask:

> Load my database schema into the 3D visualizer

The server opens a browser tab on localhost with the 3D view. If the agent does not yet have schema text, tell it how to get the schema (run the introspection query in section 8, read a migration file, or call your database MCP) and then call `load_schema`.

VS Code is not patched by `setup`. Add the project file in section 3.

---

## 3. Manual MCP config

Use this when `setup` did not detect your tool, or when you want the server only in one project.

Every config runs the same command. `npx` downloads the package on first use. No clone and no `npm install` in your repo.

```json
{
  "command": "npx",
  "args": ["--yes", "--package", "@daydream-technologies/3d-db-mcp", "3d-db-mcp"]
}
```

### Cursor

File: `~/.cursor/mcp.json` (Windows: `%USERPROFILE%\.cursor\mcp.json`).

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

If the file already has other servers, add only the `"3d-db"` object inside `mcpServers`. Restart Cursor.

### Claude Desktop

| OS | Config file |
| --- | --- |
| Windows | `%APPDATA%\Claude\claude_desktop_config.json` |
| macOS | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| Linux | `~/.config/Claude/claude_desktop_config.json` |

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

Quit Claude Desktop completely, then open it again.

### Claude Code

File: `~/.claude/settings.json`. Same `mcpServers` shape as Cursor. Restart the Claude Code session.

### Windsurf

File: `~/.codeium/windsurf/mcp_config.json`. Same `mcpServers` shape as Cursor. Restart Windsurf.

### VS Code (Copilot, Cline, Continue)

MCP config is per project. Create `.vscode/mcp.json` in the repository:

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

Reload the window. Enable the `3d-db` server if the editor asks.

---

## 4. Tools the agent can call

The server exposes four tools. The browser tab must stay open; it is the visualizer.

| Tool | What it does | Example prompt |
| --- | --- | --- |
| `load_schema` | Replaces the schema in the viewer. Accepts 3d-db JSON or raw SQL `CREATE TABLE` text. | "Load my database schema into the 3D visualizer" |
| `preview_schema_proposal` | Shows a proposed JSON schema without replacing the accepted baseline. You Accept or Dismiss it in the Agent tab. | "Preview this migration in 3D before I apply it" |
| `highlight_query` | Dims tables a `SELECT` does not touch and draws the join path. | "Show me how this query touches the database" |
| `get_schema` | Reads the schema currently shown, including relationships, row counts, and optimization tips. | "What does my schema look like right now? Any issues?" |

Use `load_schema` when the picture should match the database as it is now. Use `preview_schema_proposal` when the change is a suggestion the person should review first.

`preview_schema_proposal` and `get_schema` need the browser tab connected. If `get_schema` reports that no tab is connected, ask the agent to call `load_schema` again so the server reopens the viewer.

`load_schema` answers as soon as the message is sent. It does not mean the diagram has columns. After every load, call `get_schema` and check that `schema.tables[].columns` is non-empty.

**SQL DDL.** Package **0.1.0** kept table names and dropped columns, primary keys, and foreign keys. **0.1.2** keeps the columns, but it reports type labels in uppercase (`INTEGER`) and a `PRIMARY KEY` without a separate `NOT NULL` as `nullable: true`. A JSON proposal that uses the documented lowercase types and `nullable: false` on keys then looks like a change to every existing table. Current builds lowercase those type labels and treat `PRIMARY KEY` as not null, so that proposal stays `1 new · 0 modified` when the only real change is a new table. Still copy `rowCount` and `indexed` from the accepted schema. `INTEGER` and `integer` are the same type.

---

## 5. Cursor project rule

A rule is a standing instruction Cursor applies in this repository. It tells the agent to refresh the visualizer after schema changes instead of stopping at the database.

Create `.cursor/rules/3d-db.md` in **your** repository (not in the 3d-db repo) and paste:

````markdown
# 3d-db — keep the 3D schema view in sync

When you change this project's database schema (DDL, migrations, new tables or columns, dropped objects):

1. Build a full schema snapshot as 3d-db JSON. Include every table, not a partial diff. For tables you are not changing, copy `rowCount`, `primaryKey`, `nullable`, `indexed`, and `foreignKey` from the current schema. For Postgres or Supabase, run the introspection query in the project's 3d-db setup notes.
2. Call **`load_schema`** on the **3d-db** MCP server with that JSON.
3. Call **`get_schema`**. If any table has an empty `columns` array, the load did not stick. That is what `@daydream-technologies/3d-db-mcp` **0.1.0** does with SQL DDL. **0.1.2** and later keep columns and foreign keys. Convert the DDL to JSON only when `columns` is empty, then call `load_schema` again.
4. If the change is only a proposal the user has not applied yet, call **`preview_schema_proposal`** with JSON instead of `load_schema`. Copy every existing table from `get_schema`, including `rowCount` and `indexed`. On builds after 0.1.2, type labels are compared case-insensitively and a primary key is not null even when the DDL omitted `NOT NULL`. On package 0.1.2, copy `type` and `nullable` exactly. Change only the intended objects. Dropping `rowCount` or `indexed` still marks those tables modified (amber).
5. Do not claim the 3D view updated unless `get_schema` shows the columns you sent. `load_schema` returns success as soon as the message is sent.

The 3d-db server does not connect to the database. You read the schema with whatever database tool this project already uses, then pass the result to 3d-db.
````

Commit the rule if you want every collaborator using Cursor to get the same behavior.

---

## 6. Cursor agent skill

A skill is a longer instruction file the agent loads when the task matches its description. Use it for the Accept / Dismiss preview workflow. The rule above covers the everyday "refresh after DDL" case; the skill covers proposals.

Create `.cursor/skills/3d-db-visualizer/SKILL.md` in your repository and paste:

````markdown
---
name: 3d-db-visualizer
description: >-
  Show this project's database schema in the 3D visualizer via the 3d-db MCP
  server. Use when the user asks to visualize the schema, preview a migration,
  highlight a SQL query, or keep the 3D view in sync after DDL. Requires the
  3d-db MCP server (@daydream-technologies/3d-db-mcp).
---

# 3D database visualizer

The visualizer is a localhost page opened by the **3d-db** MCP server. You never start that server yourself; the editor starts it when the MCP connection is enabled.

## Which tool

- **`load_schema`** — Replace what is on screen. Pass extended JSON, or SQL DDL on package **0.1.2** and later. Package **0.1.0** drops columns from DDL. Always follow with `get_schema`.
- **`preview_schema_proposal`** — Send JSON only, as a preview. The accepted baseline stays until the user clicks **Accept** in the **Agent** tab. Use for a migration or redesign they should review in 3D before applying it. Do not use this to "save" a change that is already applied; use `load_schema`.
- **`highlight_query`** — Pass one `SELECT` when the user wants to see which tables a query touches. The tool does not switch sidebar tabs. The confirmation is on the **Query** tab (`Tables:` and `Joins:`). Canvas dimming of unrelated tables can be subtle.
- **`get_schema`** — Read back tables, relationships, row counts, and tips from the open viewer. If it errors because no browser tab is connected, call `load_schema` first. While a proposal is open, this returns the proposal, not the accepted baseline.

## How to get schema text

1. Prefer the project's existing database access (Supabase MCP, `psql`, an ORM schema, or migration files).
2. For Postgres or Supabase, run an `information_schema` query that returns one JSON object with `name` and `tables[]` (columns, primary keys, foreign keys, optional `rowCount`). Pass that JSON string to `load_schema`.
3. If you only have SQL, pass the DDL string to `load_schema` on package 0.1.2 or later. On 0.1.0 that creates empty tables; translate it to JSON and load again. `preview_schema_proposal` needs JSON either way.
4. After `load_schema`, call `get_schema`. If `columns` is empty, rebuild the JSON and load it again before telling the user the diagram is ready. Builds after 0.1.2 report lowercase types (`integer`, `text`, `timestamptz`) and `nullable: false` on every primary key. Package 0.1.2 still returns uppercase types and `nullable: true` unless the column was also written `NOT NULL`; copy `get_schema` exactly on that version.

## Review loop for proposals

1. Call `get_schema` only when no proposal is active, or reuse the JSON you last loaded. Copy every existing table unchanged, including `rowCount` and `indexed`. On builds after 0.1.2, type case does not matter (`INTEGER` and `integer` match) and a primary key is not null. On package 0.1.2, copy the type string and nullable flag from `get_schema` exactly.
2. Call `preview_schema_proposal` with that full JSON plus the intended change, not a partial diff and not a rewrite that drops `rowCount` or `indexed`.
3. Tell the user the **Agent** tab is showing the preview. A clean add reads like `1 new · 0 modified · 0 removed`, with the new table in green. Amber tables mean something you sent differs from the baseline (`rowCount` or `indexed`, or a real column change).
4. Point them at **Export** if they want migration SQL (baseline compared with the proposal). They should check dialect and any `DROP`.
5. Wait for **Accept** or **Dismiss**. Accept makes the proposal the new baseline in the viewer. Dismiss restores the previous picture. Neither button runs SQL on the real database.

## Errors

If JSON is rejected, fix the shape: top-level `tables` array, each table has `name` and `columns`, each foreign key is `{ "table": "...", "column": "..." }`. Relationships come only from `foreignKey` on columns.
````

Commit the skill the same way you commit the rule if the team should share it.

---

## 7. Schema format

`load_schema` accepts either JSON or SQL DDL. `preview_schema_proposal` accepts JSON only.

Full field list: [SCHEMA_FORMAT.md](https://github.com/DayDream-Technologies/3d-db/blob/main/docs/SCHEMA_FORMAT.md).

Minimum JSON:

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

- `name` on the root object is optional. `tables` is required.
- `rowCount` only affects box size in the 3D view. Omit it if you do not know it.
- A column `foreignKey` is `{ "table": "other_table", "column": "id" }`. There is no separate edges list.
- `nullable` defaults to nullable when omitted. `indexed: false` on a foreign key can surface an index tip.

SQL the agent can pass to `load_schema` on package 0.1.2 or later. Package 0.1.0 keeps the table names and drops the columns. A current build reports these types in lowercase, and each `PRIMARY KEY` as not null:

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

---

## 8. Getting JSON out of Postgres or Supabase

Run this in the Supabase SQL editor, `psql`, or any Postgres client. It returns one text cell. Copy that JSON into `load_schema`, or have the agent run the query and pass the cell value through.

Replace both `'public'` schema filters if your tables live elsewhere.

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

`row_count` comes from the statistics collector (`n_live_tup`), not an exact `COUNT(*)`. That is good enough for box size. The `indexed` flag is a text match on `pg_indexes` and can be noisy; delete those keys if the tips look wrong.

Other engines: the repo has import notes for [Postgres](https://github.com/DayDream-Technologies/3d-db/blob/main/docs/IMPORT_POSTGRES.md), [MySQL](https://github.com/DayDream-Technologies/3d-db/blob/main/docs/IMPORT_MYSQL.md), and [MongoDB](https://github.com/DayDream-Technologies/3d-db/blob/main/docs/IMPORT_MONGODB.md). You only need the JSON shape in section 7. How you produce it is up to your stack.

Typical agent loop:

1. Run the query (or read migrations).
2. Call `load_schema` with the JSON or DDL.
3. After the next migration, repeat.

---

## 9. How it works

```text
AI tool  --stdio-->  npx 3d-db-mcp  --WebSocket-->  browser tab (localhost)
                         |
                         +-- serves the 3D viewer on 127.0.0.1
```

When a session starts, the server:

1. Binds to `127.0.0.1` on a free port starting at 4242.
2. Generates a one-time token.
3. Opens `http://localhost:<port>?token=<token>`.
4. Serves the visualizer from files bundled in the npm package.
5. Forwards `load_schema`, `preview_schema_proposal`, `highlight_query`, and `get_schema` to that tab over a WebSocket.

The token is required on the WebSocket, so another local page cannot attach. Nothing listens on a public interface. No database URL is written into the MCP config. The process exits when the AI session ends (stdin closes, or SIGINT / SIGTERM).

---

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The agent says it has no 3d-db tools | The config file path and key (`mcpServers` vs `servers` for VS Code). Restart the editor after editing the file. |
| Browser did not open | The server calls the OS to open a tab when the MCP process starts. It does not print the URL (stdout is reserved for the MCP protocol). Check the editor's MCP panel to confirm `3d-db` is running, and that a browser is installed and allowed to open localhost links. |
| `get_schema` times out or says no tab is connected | The visualizer tab was closed. Call `load_schema` to reconnect. |
| Schema looks empty | The text passed in was not JSON with a `tables` array and was not `CREATE TABLE` SQL. |
| Tables appear, but every column list is empty and every table is "missing a primary key" | The installed package is 0.1.0. Call `load_schema` again with JSON, or upgrade to 0.1.2 or later. |
| A proposal marks every existing table modified | On package 0.1.2, lowercase types and `nullable: false` on primary keys did not match a DDL load. Upgrade to a build that lowercases SQL types and treats `PRIMARY KEY` as not null. Also copy `rowCount` and `indexed` from the accepted schema. |
| Setup skipped every tool | Claude Desktop, Claude Code, Cursor, or Windsurf is not installed in the default location. Paste the JSON from section 3 by hand. |

More on the published server: [mcp-server/README.md](https://github.com/DayDream-Technologies/3d-db/blob/main/mcp-server/README.md).
