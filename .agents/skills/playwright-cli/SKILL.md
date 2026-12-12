---
name: playwright-cli
description: Explore and debug Ordero pages interactively with the workspace Playwright CLI, capture browser evidence and derive stable locators. Use workflow-tests for automated app specs.
allowed-tools: Bash(playwright-cli:*) Bash(npx:*) Bash(npm:*)
---

# Interactive browser checks

Use the installed `@playwright/cli` from the repo root. Examples in the references use `playwright-cli` as shorthand for `pnpm exec playwright-cli`. On Windows the installed binary is `.\node_modules\.bin\playwright-cli.cmd`. Check `--help` for supported flags.

Use the actual running app URL and an isolated session. For a local Platform sign-in page on port 3000, for example, inspect its accessible snapshot before choosing a target.

```sh
pnpm exec playwright-cli -s=ordero-check open http://127.0.0.1:3000/sign-in
pnpm exec playwright-cli -s=ordero-check snapshot
```

Use current refs for `click`, `fill` or `generate-locator`, and `press` for keyboard paths. Refresh the snapshot after transitions. Check visible results and focus. Use `console`, `network` or a scoped screenshot for diagnosis. Close your own session with `pnpm exec playwright-cli -s=ordero-check close`. Do not disturb other sessions or expose credentials in logs, traces or snapshots.

For repeatable routed checks use [workflow-tests](../workflow-tests/SKILL.md). Store's automated tests use a separate app instance and fixture backend. A normal development session may use a remote backend. Use test records and an isolated backend for write scenarios.

## Targeted references

- [Sessions](references/session-management.md) and [storage](references/storage-state.md)
- [Network mocks](references/request-mocking.md) and [running code](references/running-code.md)
- [Inspecting attributes](references/element-attributes.md) and [generating tests](references/test-generation.md)
- [Debugging specs](references/playwright-tests.md), [traces](references/tracing.md) and [video](references/video-recording.md)
