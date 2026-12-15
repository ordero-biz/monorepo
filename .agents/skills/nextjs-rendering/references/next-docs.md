# Look up version-matched Next.js documentation

1. In the target app, check `node -p "require('next/package.json').version"`. If dependencies are absent, compare its manifest and `pnpm-lock.yaml`. Inspect the app's router, configuration and runtime.
2. Prefer version-matched `node_modules/next/dist/docs/` when available. For 16.1.6 use the root `.next-docs/` copy and its `index-16.1.6.md`. If the cache is missing, run `pnpm docs:next` from the repository root. The command needs network access and replaces the Git-ignored cache. Keep hand-written material elsewhere.
3. Search filenames and contents for the exact symbol, directive, configuration key or routing convention. Use the App Router tree first. For example, from the root run

   ```sh
   rg --no-ignore --files .next-docs/01-app -g 'after.mdx'
   rg --no-ignore -l -F 'cacheLife' .next-docs/01-app/03-api-reference
   ```

4. Read the relevant sections, including prerequisites and version history. Distinguish function, configuration and file conventions that share a name. Check availability, stability, deprecations, required flags, import path, async signature, router and runtime restrictions, and cache effects as applicable.
5. If local docs are unavailable or omit the API, check the [16.1.6 release sources](https://github.com/vercel/next.js/tree/v16.1.6/docs) or the corresponding tag for the target version. Check version history before drawing a conclusion. Explain unsupported APIs and offer a compatible approach. Flag any required upgrade or experimental opt-in before proceeding. If evidence is unavailable, state the uncertainty and avoid relying on an unverified API.

## On upgrades

Follow [Next.js agent setup](https://nextjs.org/docs/app/guides/ai-agents). Prefer bundled documentation when available. When the cache is needed, update the version and index filename in `docs:next` together, regenerate the cache and update this reference. If apps diverge, resolve each version independently. Update the rendering skill when an adopted pattern changes the project's conventions.
