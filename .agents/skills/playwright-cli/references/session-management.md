# Browser sessions

From the repo root run `pnpm exec playwright-cli list` to see sessions. Pick an unused name and use the same `-s=<name>` throughout. Use separate sessions when reproducing interactions between users. Tabs in one session share storage.

```sh
pnpm exec playwright-cli -s=ordero-layout open http://127.0.0.1:3000/sign-in
pnpm exec playwright-cli -s=ordero-layout resize 390 844
pnpm exec playwright-cli -s=ordero-layout snapshot
pnpm exec playwright-cli -s=ordero-layout close
```

For an explicitly attached browser use `detach` to leave it running. Keep a temporary profile by default. Inspect `--help open` for browser, configuration and persistence options.
