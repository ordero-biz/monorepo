# Video evidence

For a reproducible defect first check the configured Playwright Test artifacts. `apps/store/e2e/SupplyRefresh.spec.ts` records video and trace. Use the app report to inspect the failing step.

For interactive recordings, open the named test session first. Start recording before the interaction, show the initial state, reproduce the action and wait for the result. Use the installed CLI's `--help video-chapter` for optional chapter markers.

```sh
pnpm exec playwright-cli -s=ordero-check video-start workflow.webm
pnpm exec playwright-cli -s=ordero-check snapshot
```

Perform the relevant steps in the same session, then run `pnpm exec playwright-cli -s=ordero-check video-stop` before closing. Verify the output file. Use test data only and keep recordings outside tracked source files. Prefer a trace when timing, requests or DOM changes are the key evidence.
