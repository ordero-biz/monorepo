# Tracing

For an isolated CLI session, open the browser, run `tracing-start`, reproduce the issue and run `tracing-stop` using the same session name. Follow the output paths printed by the installed CLI. Traces include sensitive page and network data.

For a Playwright Test trace archive, run `pnpm exec playwright show-trace <trace.zip>` or open the app's report with `pnpm exec playwright show-report apps/store/playwright-report`. Compare before/after snapshots, request timing and focus around the first incorrect action. Browser traces cannot establish what the server prefetched. Check the test backend or page-level test for that path.
