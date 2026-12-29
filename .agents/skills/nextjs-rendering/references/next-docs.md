# Look up version-matched Next.js documentation

1. In the target app, check `node -p "require('next/package.json').version"`. If dependencies are absent, compare its manifest and `pnpm-lock.yaml`. Inspect the app's router, configuration and runtime.
2. Read the version-matched documentation bundled in the target app's `node_modules/next/dist/docs/`. Run `pnpm docs:next` at the repository root to locate the installed indexes for both apps. Install dependencies with `pnpm install --frozen-lockfile` if needed.
3. Search filenames and contents for the exact symbol, directive, configuration key or routing convention. Use the App Router tree first. For example, from the root run

   ```sh
   rg --no-ignore --files apps/store/node_modules/next/dist/docs/app -g 'after.md'
   rg --no-ignore -l -F 'cacheLife' apps/store/node_modules/next/dist/docs/app/api-reference
   ```

4. Read the relevant sections, including prerequisites and version history. Distinguish function, configuration and file conventions that share a name. Check availability, stability, deprecations, required flags, import path, async signature, router and runtime restrictions, and cache effects as applicable.
5. If local docs are unavailable or omit the API, check the [16.5.2 release sources](https://github.com/vercel/next.js/tree/v16.5.2/docs) or the corresponding tag for the target version. Check version history before drawing a conclusion. Explain unsupported APIs and offer a compatible approach. Flag any required upgrade or experimental opt-in before proceeding. If evidence is unavailable, state the uncertainty and avoid relying on an unverified API.

## On upgrades

Follow [Next.js agent setup](https://nextjs.org/docs/app/guides/ai-agents). Prefer bundled documentation when available. Verify `pnpm docs:next` resolves the installed docs for both apps and update the release link and examples in this reference. If apps diverge, resolve each version independently. Update the rendering skill when an adopted pattern changes the project's conventions.
