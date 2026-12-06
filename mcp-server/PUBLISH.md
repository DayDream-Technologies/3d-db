# Publishing the MCP Package

Steps that must be done manually before CI can publish automatically.

---

## One-time setup

### 1. Create the npm organization

1. Go to [npmjs.com/signup](https://www.npmjs.com/signup) (or log in)
2. Navigate to **Organizations** → **Create Organization**
3. Name it `daydream-technologies` (this creates the `@daydream-technologies` scope)
4. Add any team members who should have publish access

### 2. Generate an npm access token

1. On npmjs.com → click your avatar → **Access Tokens**
2. Click **Generate New Token** → choose **Automation** (for CI)
3. Copy the token (you won't see it again)

### 3. Add the token to GitHub Actions secrets

1. Go to the repo on GitHub: `github.com/DayDream-Technologies/3d-db`
2. **Settings** → **Secrets and variables** → **Actions**
3. Click **New repository secret**
4. Name: `NPM_TOKEN`
5. Value: paste the token from step 2
6. Click **Add secret**

### 4. Install the MCP Publisher CLI (local machine)

```bash
brew install mcp-publisher
```

Or download the binary:

```bash
curl -sL "https://github.com/modelcontextprotocol/registry/releases/download/latest/mcp-publisher_$(uname -s | tr '[:upper:]' '[:lower:]')_$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/').tar.gz" | tar xz mcp-publisher
sudo mv mcp-publisher /usr/local/bin/
```

### 5. Authenticate with the MCP Registry

```bash
cd mcp-server
mcp-publisher login github
```

This opens a browser for GitHub OAuth. The namespace `io.github.DayDream-Technologies/*` is tied to the `DayDream-Technologies` GitHub org. The registry name is case-sensitive and must match that org login.

### 6. First-time publish to the MCP Registry

After the npm package is live (either via CI or manual `npm publish`):

```bash
cd mcp-server
mcp-publisher publish
```

Verify it shows up:

```bash
curl "https://registry.modelcontextprotocol.io/v0/servers?search=io.github.DayDream-Technologies/3d-db"
```

### 7. Request GitHub curated registry listing

Email **partnerships@github.com** with:

- Package name: `@daydream-technologies/3d-db-mcp`
- MCP Registry name: `io.github.DayDream-Technologies/3d-db`
- GitHub repo: `https://github.com/DayDream-Technologies/3d-db`
- Brief description of what the server does

This gets the server listed in GitHub's browsable MCP catalog (the "Install in VS Code" button experience).

---

## Publishing a new version

Releases are patch bumps from the version currently on npm. Pushing to `main` runs `.github/workflows/publish-mcp.yml` when the commit touches the packaged app:

- `src/`, `public/`, or the root Vite/TypeScript/Tailwind inputs (these become `mcp-server/static/`)
- `mcp-server/` (the server that npm publishes)
- this workflow file

The workflow reads `npm view @daydream-technologies/3d-db-mcp version`, increments the patch number, writes that version into `package.json` and both version fields in `server.json` for the publish only, publishes, then pushes a `vX.Y.Z` tag. Those version edits are not committed back.

Publish uses [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) (GitHub Actions OIDC). It does not use `NPM_TOKEN`. Classic tokens were removed in November 2025, and a granular token that only has organization access cannot publish packages. Direct publish with a granular token is going away in January 2027.

On the package settings for `@daydream-technologies/3d-db-mcp`, add a GitHub Actions trusted publisher:

- Organization or user: `DayDream-Technologies`
- Repository: `3d-db`
- Workflow filename: `publish-mcp.yml`
- Environment name: leave empty
- Allowed actions: turn on direct `npm publish`

A publisher created now defaults to stage-only. The first successful publish has to happen within 2 days of creating that publisher, or npm expires it.

Docs-only and `.cursor/` changes do not publish. Use **Actions → Publish MCP Package → Run workflow** to publish the current `main` without a matching path change.

A minor or major bump is a one-off: set the new version on npm with the manual steps below, and later automatic releases continue from that version.

---

## Manual publish (without CI)

Publish from a machine logged in with access to `@daydream-technologies`. Set the version first. `0.1.0` is already on npm, so publishing it again fails.

```bash
# From the repo root
npm run build:mcp

cd mcp-server
npm version 0.2.0 --no-git-tag-version
# Set the same version on "version" and "packages[0].version" in server.json, then:
npm publish
mcp-publisher publish
```

---

## Verifying the package works

After publishing, test from a clean environment:

```bash
npx --yes --package @daydream-technologies/3d-db-mcp 3d-db-mcp setup
```

This should detect your installed AI tools and configure them. Then restart your AI tool and ask it to load a schema.
