# OpenAPI MCP Setup

This repository includes a repo-local [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) server so AI coding agents can automatically inspect the live Ordero backend Swagger/OpenAPI specification without pasting Swagger links into every prompt.

All supported agents run the **exact same** Node.js stdio MCP server (`tools/openapi-mcp/server.mjs`). Only the thin config entrypoints differ because each agent reads project-level MCP configs from a different path.

## File Map

| File | Intention |
| --- | --- |
| `tools/openapi-mcp/server.mjs` | Zero-dependency Node.js (>= 24) stdio MCP server shared by all agents. Fetches the live OpenAPI JSON from `OPENAPI_URL`, caches it in memory, and exposes focused inspection tools with `$ref` resolution and cycle protection. |
| `tools/openapi-mcp/server.test.mjs` | Node built-in test suite (`pnpm test:openapi-mcp`) covering `$ref`/Path Item resolution, parameter merging, tool handlers, caching, and stdio JSON-RPC transport. |
| `.mcp.json` | Project-level MCP server registration for **Claude Code** (and other MCP clients that read root `.mcp.json`). Points to `node tools/openapi-mcp/server.mjs`. |
| `.codex/config.toml` | Project-level MCP server registration for **Codex CLI**. Points to `node tools/openapi-mcp/server.mjs`. |
| `.agents/plugins/ordero-openapi/plugin.json` | Workspace plugin manifest required by **Antigravity** to discover a repo-level MCP config (Antigravity only loads standalone `mcp_config.json` globally in `~/.gemini/config/`, so project-scoped MCP servers are declared inside `.agents/plugins/<name>/`). Contains no custom logic. |
| `.agents/plugins/ordero-openapi/mcp_config.json` | **Antigravity** MCP server definition inside the workspace plugin. Sets `cwd: "../../.."` so `tools/openapi-mcp/server.mjs` resolves from the repository root on any machine. |
| `AGENTS.md` | Always-loaded repository rules; includes a short `Backend API Contract` rule so every agent checks `ordero-openapi` before implementing or verifying API endpoints, DTOs, or query params. |
| `CLAUDE.md` | Thin `@AGENTS.md` import so all Claude Code versions load the same repository rules (including `Backend API Contract`). |
| `.agents/skills/platform-http-requests/SKILL.md` | Detailed HTTP/API skill; tells agents which `ordero-openapi` tools to call (`search_endpoints`, `get_endpoint`, `get_schema`, `refresh_spec`) when working on API helpers, route handlers, or server-state hooks. |

## Exposed MCP Tools

- `list_endpoints` — List endpoints with optional `tag`, `method`, or `pathPrefix` filters.
- `search_endpoints` — Tokenized keyword search across paths, `operationId`, summaries, descriptions, tags, parameter names, and referenced schemas (multi-word queries match when all tokens appear).
- `get_endpoint` — Inspect a single endpoint's merged path/operation parameters, request body, responses, security, and resolved DTO schemas (`resolveRefs: true` by default).
- `list_schemas` — List schema names from `components.schemas` with an optional keyword filter.
- `get_schema` — Inspect a single schema from `components.schemas` with nested `$ref` resolution.
- `refresh_spec` — Clear the in-memory cache and re-fetch the live OpenAPI document immediately.

Resolved object `$ref` entries include a `$resolvedFrom` pointer (for example `#/components/schemas/PatchFieldLong`) so wrapper DTOs like Springdoc `PatchField<T>` keep their concrete type provenance even when inlined. OpenAPI 3.1 schema references with adjacent constraint keywords stay intact so referenced and local constraints both apply.

## Working Directory & Reloading

- Launch **Claude Code** and **Codex** from the repository root so relative `tools/openapi-mcp/server.mjs` paths in `.mcp.json` and `.codex/config.toml` resolve cleanly.
- Stdio MCP servers remain resident across turns; reload or restart the MCP server in your agent after editing `tools/openapi-mcp/server.mjs`.

## Configuration

| Environment Variable | Default | Purpose |
| --- | --- | --- |
| `OPENAPI_URL` | `https://ordero-service-production.up.railway.app/v3/api-docs` | Raw OpenAPI JSON endpoint (not the Swagger UI HTML page). Override to point at a local backend instance if needed. |
| `OPENAPI_CACHE_TTL_MS` | `300000` (5 minutes) | In-memory cache TTL before automatically re-fetching the live spec. |

## Verification

Run the server unit and stdio transport tests with (note: root `pnpm test` runs workspace packages via Turbo and does not include `tools/openapi-mcp`):

```bash
pnpm test:openapi-mcp
```

## Adding Another Agent

To enable the same MCP server in another MCP-compatible tool (for example Cursor or VS Code), add that tool's project-level MCP config file pointing at:

- **Command**: `node`
- **Args**: `["tools/openapi-mcp/server.mjs"]`
- **Env** (optional): omit `OPENAPI_URL` so the default in `tools/openapi-mcp/server.mjs` remains the single source of truth and shell `OPENAPI_URL` overrides work without editing tracked config files.
