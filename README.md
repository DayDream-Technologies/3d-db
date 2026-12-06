# 3D Database Visualizer

See your database schema in 3D from Claude, Cursor, Windsurf, or VS Code. Tables scale with row count, foreign keys light up on hover, and your AI can load, preview, and query the picture without cloning this repository.

Live demo: https://daydream-technologies.github.io/3d-db/

A plain-language explanation for reviewers and non-technical readers: [docs/ABOUT.md](docs/ABOUT.md).

- **Table size tracks row count** so large tables stand out
- **Hover a column** to follow shared keys and foreign-key paths
- **Simplification tips** from primary keys, foreign keys, indexes, width, and nullability
- **Query highlight** dims tables a `SELECT` does not touch and draws the joins
- **Proposal preview** shows a migration in 3D before you accept it
- **Paste JSON or SQL** — the viewer is static; your AI tool talks to the database

## Quick start

Node.js 18 or later. Run this once:

```bash
npx --yes --package @daydream-technologies/3d-db-mcp 3d-db-mcp setup
```

Restart your AI tool and ask: "Load my database schema into the 3D visualizer." A browser tab opens on localhost.

The setup command configures Claude Desktop, Claude Code, Cursor, and Windsurf. For VS Code, tool details, and how the server works, see [mcp-server/README.md](mcp-server/README.md).

Agents in another repository can follow [SKILL.md](SKILL.md) alone. That file installs the published package and operates the visualizer without cloning this repo.

## What your AI can do

| Tool | What it does | Example prompt |
|------|----------------|----------------|
| `load_schema` | Replace the diagram with JSON or SQL `CREATE TABLE` text | "Load my database schema into the 3D visualizer" |
| `preview_schema_proposal` | Show a proposed schema without replacing the accepted baseline | "Preview this migration in 3D before I apply it" |
| `highlight_query` | Dim unrelated tables and draw the join path for a `SELECT` | "Show me how this query touches the database" |
| `get_schema` | Read tables, relationships, row counts, and tips from the open viewer | "What does my schema look like right now? Any issues?" |

## Schema format

`load_schema` accepts a JSON object with a `tables` array, or PostgreSQL-style `CREATE TABLE` statements. `preview_schema_proposal` accepts JSON only. Row counts are not in DDL — set `rowCount` in JSON or edit them in the **Table** tab.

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
    }
  ]
}
```

Full field list: [docs/SCHEMA_FORMAT.md](docs/SCHEMA_FORMAT.md).

## Importing a real database

- [Supabase](docs/IMPORT_SUPABASE.md)
- [Postgres](docs/IMPORT_POSTGRES.md)
- [MySQL](docs/IMPORT_MYSQL.md)
- [MongoDB](docs/IMPORT_MONGODB.md)

The in-app **Import** tab links to the same guides under `public/docs`.

## Contributing

```bash
git clone https://github.com/DayDream-Technologies/3d-db.git
cd 3d-db
npm install
npm run dev
```

Open the URL Vite prints. The e-commerce sample loads automatically.

```bash
npm test
npm test --prefix mcp-server
```

Build, GitHub Pages, and the project layout are in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE).
