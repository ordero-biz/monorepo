# Debugging routed tests

Use the app's Playwright config. From the workspace root, run a single file first.

```sh
pnpm --dir apps/store test:e2e:file e2e/SupplyRefresh.spec.ts
pnpm exec playwright test -c apps/store/playwright.config.ts SupplyRefresh.spec.ts --workers=1 --debug=cli
```

For CLI debugging, keep the test process running and attach with `pnpm exec playwright-cli attach <session>` using the identifier printed by Playwright. Inspect the page with `snapshot`, `step-over` and `resume`. Detach when done and let the runner finish. After a correction rerun without debugging. Use [workflow-tests](../../workflow-tests/SKILL.md) for isolation and mock boundaries.
