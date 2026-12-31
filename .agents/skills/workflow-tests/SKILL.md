---
name: workflow-tests
description: Add or choose Ordero regression tests for app workflows, form hooks, API helpers, query hydration, shared UI, Storybook accessibility and routed Playwright scenarios.
---

# Test the observable boundary

Use [testing](../../../docs/testing.md) and the actual workspace scripts. Pick the smallest layer that fails if the behavior breaks. For backend contracts verify [live OpenAPI](../platform-http-requests/SKILL.md) before asserting a request shape.

## Choose the layer

- **Pure logic** — Colocate Vitest tests for normalizers, comparisons, generation, eligibility, validation, URL parsing and merge policies. Include empty, zero, unchanged, clearing, boundary and conflicting values as relevant.
- **HTTP** — Test generic transport with mocked fetch. Test resource helpers through `apiFetch` at the request boundary, including method, encoded path, query, serialized body and normalized result. Test route handlers with `NextRequest` and the nearest server helper mocked. Check real header filtering in `packages/next-api`. Use `node --test tools/openapi-mcp/server.test.mjs` for MCP behavior.
- **Server state** — Exercise the query function's success and thrown error. For prefetch, assert the server inputs, dehydrated key and hydrated consumer agree. For mutations verify pending, failure, success callbacks and specific cache effects using a fresh query client. Check both old and new owners and absence of duplicate requests.
- **Hook submission** — Use `prepareFormHookTestSetup({ hookProps, useFormHook })` from `@/test/prepareFormHookTestSetup` for a default submit. Mock the feature submit action. Cover toast and callback results. Use real form content for field registration, visible errors, array interactions and distinct intents.
- **Feature UI** — Use the app's `@/test/prepareSetup`. `prepareStoreSetup` provides locale, toast and a new query client. `preparePlatformSetup` provides toast and query. For custom hook tests use local `createTestQueryClient` and `createTestQueryProvider` where appropriate.
- **Shared UI** — Use `prepareSetup` from `@ordero/test-config/react` with repeated defaults or wrappers. See [setup example](../ui-routine-conventions/references/prepare-setup-example.md). For browser-dependent interaction, themes and accessibility see [Storybook checks](../../../docs/accessibility-testing.md).

Use Vitest globals, Testing Library roles/names, `userEvent.setup()` and awaited interactions. Destructure asserted prop overrides from `setup(...)`. Use `renderResult.rerender` for prop changes. One-off host markup can use `render`. Test visible outcomes, keyboard and accessible relationships. Avoid private DOM, SVG, token or class assertions. Mock the module the consumer actually imports, preserve neighboring exports via inline async `vi.importActual` and use `vi.hoisted` for shared mock functions. In feature tests mock the nearest app-owned helper.

For changes to large collection validation, submit invalid data, correct a cell,
then type again. Assert affected peer errors update, unrelated errors survive
and resubmission checks offscreen rows. Where the full validator is observable,
verify ordinary corrections skip it. Keep timing assertions in
[production benchmarks](../../../docs/form-performance.md#interaction-budgets).

## Routed flows

Use app Playwright specs for browser history, focus, cookie redirects and composed screens. Store's `playwright.config.ts` starts isolated Next on 3001 and `e2e/support/backend.mts` on 3101. Use `apps/store/e2e/fixtures` and per-test records for SSR plus browser requests. Browser `page.route` alone cannot intercept server prefetch. Platform has a separate config on 3000.

Register route mocks and request waits before the triggering action. Check the relevant method/body and the resulting screen. Wait for a usable interactive control after SSR. For refresh scenarios follow `apps/store/e2e/SupplyRefresh.spec.ts` or `TransferRefresh.spec.ts` to change fixture state and trigger focus refetch without reload. Keep tests independent of production accounts.

## Run focused checks from the repo root

```sh
pnpm --dir apps/store test src/features/supplies
pnpm --dir apps/store typecheck
pnpm --dir apps/store format
pnpm --dir apps/store test:e2e:file e2e/SupplyRefresh.spec.ts
pnpm --dir packages/ui test src/components/DataTable
pnpm --dir packages/ui test:storybook
```

Replace workspace and test filter for the task. Use the workspace's installed Vitest binary from that directory if necessary. For shared changes check affected consumers. Report what ran, failures and material gaps.
