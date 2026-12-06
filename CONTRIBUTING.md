# Contributing

## Setup

```bash
git clone https://github.com/DayDream-Technologies/3d-db.git
cd 3d-db
npm install
npm run dev
```

Open the URL Vite prints. The e-commerce sample loads automatically.

## Tests

```bash
npm test
npm test --prefix mcp-server
```

Logic changes in `src/` or `mcp-server/src/` need a Vitest test next to the module. Skip the 3D canvas, scene components, and panel layout. GitHub Actions runs both suites on pull requests and on pushes to `main`.

## Build and GitHub Pages

```bash
npm run build
npm run preview   # optional local check of dist/
```

`.github/workflows/deploy.yml` builds and publishes to Pages on every push to `main`.

1. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Push to `main`. The workflow installs dependencies (`npm ci`), sets `VITE_BASE_PATH` from `actions/configure-pages` (for example `/3d-db/`), runs `npm run build`, copies `index.html` to `404.html` for SPA fallback, and deploys `dist/`.

The site is published at `https://<user>.github.io/3d-db/`.

Manual deploy:

```bash
npm run deploy      # uses gh-pages to push dist/ to the gh-pages branch
```

`vite.config.ts` uses `VITE_BASE_PATH` when set (CI). Otherwise it uses `./` for local dev and `gh-pages` hosting.

## Project layout

| Path | Purpose |
|------|---------|
| `public/samples/*.json` | Bundled sample schemas and row counts |
| `public/docs/*.md` | Import guides and JSON format, linked from the UI |
| `docs/*.md` | The same markdown for browsing on GitHub |
| `src/scene/` | Three.js / R3F scene, layout, hover edges |
| `src/parsers/` | JSON and SQL (`CREATE TABLE`) to the internal model |
| `src/analysis/` | Tips and SQL SELECT parsing for highlights |
| `src/export/` | JSON and Markdown for agents |
| `mcp-server/` | Published MCP server (`@daydream-technologies/3d-db-mcp`) |
| `SKILL.md` | Standalone skill for using the visualizer from another repository |

## Agent proposal preview in this repo

With `npm run dev`, the **Agent** sidebar tab previews proposed schema JSON against the accepted baseline. **Export** writes migration SQL. Optional gitignored workspace files live under `.3d-db-workspace/`.

- [`.cursor/skills/3d-db-workspace-schema/SKILL.md`](.cursor/skills/3d-db-workspace-schema/SKILL.md) — local baseline file
- [`.cursor/skills/3d-db-visualizer-proposals/SKILL.md`](.cursor/skills/3d-db-visualizer-proposals/SKILL.md) — preview, accept, and dismiss workflow

Outside repositories should use the root [SKILL.md](SKILL.md) and the published npm package, not these dev-only skills.

## Pull requests

Open a pull request against `main`.

Do not bump `mcp-server/package.json` or `mcp-server/server.json`, and do not create `v*` tags. The version on npm is the source of truth. `.github/workflows/publish-mcp.yml` bumps the patch version and publishes when a push to `main` changes the visualizer or `mcp-server/`.

## License

This project is [MIT](LICENSE). By contributing, you agree that your contributions are licensed under the same license.
