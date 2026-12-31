# Development

## Backend Configuration

Each Next.js app has its own local backend configuration. Environment files are
ignored and must never be committed.

For normal local-backend development, copy the app's example file to
`.env.local` and set `BACKEND_API_URL`:

```bash
cp apps/platform/.env.example apps/platform/.env.local
cp apps/store/.env.example apps/store/.env.local
```

Next.js loads `.env.local` automatically when its development server starts.
Restart the server after changing the file.

To run against a remote backend, also create `.env.remote` for the relevant
app, set its `BACKEND_API_URL` to the remote URL, and use the
`dev:remote` script. The script explicitly loads `.env.remote`, so its URL
takes precedence over the local value.

## Commands

| App | Local backend | Remote backend | URL |
| --- | --- | --- | --- |
| Platform | `pnpm --dir apps/platform dev` | `pnpm --dir apps/platform dev:remote` | http://localhost:3000 |
| Store | `pnpm --dir apps/store dev` | `pnpm --dir apps/store dev:remote` | http://localhost:3001 |

The same commands are available from the repository root:
`pnpm dev:platform`, `pnpm dev:platform:remote`, `pnpm dev:store` and
`pnpm dev:store:remote`.

Both backend URLs use the server-only `BACKEND_API_URL` variable. Do not
prefix it with `NEXT_PUBLIC_`.

### Local HTTPS

To run a local development server over HTTPS (for Secure Context browser APIs such as the async Clipboard API on non-`localhost` hosts), use the `:https` scripts:

- `pnpm --dir apps/store dev:https` (or `dev:remote:https`)
- `pnpm --dir apps/platform dev:https` (or `dev:remote:https`)

Next.js automatically generates a local development certificate in `certificates/` (gitignored) on first run.

## Project skills

Edit skills in `.agents/skills/<name>/SKILL.md`. Codex and Antigravity read
that directory directly. Local `pnpm install` links each skill into the
Git-ignored `.claude/skills/` directory for Claude Code. It uses directory
junctions on Windows and relative symbolic links on macOS and Linux.

Edits are shared immediately. Run `pnpm skills:sync` after adding, renaming
or removing skills, or if install scripts were disabled. Restart an open agent
session if its skill list is stale. The sync removes only obsolete links to
same-named skills in this checkout and reports conflicting local entries
without replacing them. CI skips automatic setup.

### Modern Web Guidance

The [project skill](../.agents/skills/modern-web-guidance/SKILL.md) uses the
workspace's pinned Google CLI on demand. No separate agent plugin is needed.
Run commands from the repository root so the CLI reads the shared `.mwgrc`
telemetry opt-out. For example, to investigate a new responsive table layout,
search first and retrieve the matching guide by ID.

```sh
pnpm exec modern-web-guidance search "responsive data table"
pnpm exec modern-web-guidance retrieve responsive-table
```

Routine edits and reviews skip these calls. When upgrading the CLI, update the
exact dependency and lockfile together and verify both commands.

### Specialized UI guidance

Use these project skills selectively. They add no production instrumentation,
browser APIs or background audits.

- [Web performance](../.agents/skills/web-performance/SKILL.md) covers Core Web
  Vitals and targeted investigation of loading, responsiveness and layout shifts.
- [Next.js rendering](../.agents/skills/nextjs-rendering/SKILL.md) covers server
  and client boundaries, data ownership, streaming and hydration. Check the
  [official documentation lookup](../.agents/skills/nextjs-rendering/references/next-docs.md)
  when upgrading either app.
- [Browser agent readiness](../.agents/skills/agent-ready-ui/SKILL.md) covers
  discoverable controls, observable outcomes and safe recovery. WebMCP remains
  optional and requires a separate decision.

### Next.js documentation for agents

Before implementing or reviewing Next.js behavior, follow the
[version-matched documentation procedure](../.agents/skills/nextjs-rendering/references/next-docs.md)
for bundled docs and upgrades. Run `pnpm docs:next` to locate the installed
documentation indexes for both apps.

## Backend OpenAPI / Swagger for AI Agents

The repository includes a shared repo-local MCP server (`tools/openapi-mcp/server.mjs`) so AI coding agents can inspect the live backend OpenAPI contract automatically. See `docs/openapi-mcp.md` for the full file map, supported agents, and configuration options.
