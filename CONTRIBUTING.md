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

## Pull requests

Open a pull request against `main`.

Do not bump `mcp-server/package.json` or `mcp-server/server.json`, and do not create `v*` tags. The version on npm is the source of truth. `.github/workflows/publish-mcp.yml` bumps the patch version and publishes when a push to `main` changes the visualizer or `mcp-server/`.

## License

This project is [MIT](LICENSE). By contributing, you agree that your contributions are licensed under the same license.
