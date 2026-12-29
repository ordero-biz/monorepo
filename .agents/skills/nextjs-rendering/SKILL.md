---
name: nextjs-rendering
description: Design or review Next.js App Router rendering boundaries, SSR, streaming, TanStack Query hydration, caching, duplicate fetches and client bundle decisions. Use when rendering behavior changes or a specific issue is suspected.
---

# Next.js rendering

Follow the [official documentation lookup](references/next-docs.md) required by `AGENTS.md`. Use the [live OpenAPI procedure](../platform-http-requests/SKILL.md#verify-the-contract-first) when implementing or reviewing backend calls. Keep reviews static.

## Trace the route

- Compare direct load and client navigation from access checks and route inputs through providers to the interactive feature. Keep server helpers out of client imports and send only authorized, serializable data.
- Check initial markup for differences in locale, time zone, IDs and persisted preferences. Preserve focus and draft state across loading boundaries.
- Identify work blocking the initial shell and optional heavy editors entering the client graph. Use [web performance](../web-performance/SKILL.md) for specific loading or interaction risks.

## Trace data and recovery

- Choose server-only rendering, hydrated data or a client-only query according to first-paint needs and ownership after interaction. Compare the Store products page under `apps/store/src/app/(protected)/products` with the Platform stores list. Preserve deliberate client-only flows.
- Prefetch data needed for the first meaningful render. Check whether unrelated reads can load independently. For query client setup, shared inputs and dehydration, use the [cached reads recipe](../platform-http-requests/SKILL.md#cached-reads).
- On duplicate reads compare mode, pagination, filters, timestamps, freshness, refetch settings and provider remounts. Distinguish intentional draft refresh from a mismatched key. Trace Next.js cache behavior separately from the browser query cache. Never share private results across users or tenants.
- Handle failed prefetch explicitly. [TanStack SSR](https://tanstack.com/query/latest/docs/framework/react/guides/ssr) can omit failed queries from dehydrated state. Keep client loading, retry and error paths. Use explicit server error handling for decisions required before rendering. Separate expected empty, missing and forbidden outcomes from unexpected failures handled by a segment error boundary.

Explain the first visible content, request dependencies, state owners and recovery on reload, navigation and failure. Report concrete evidence in reviews. Use the [documentation and skills checklist](../strict-code-review/references/documentation-and-skills.md) when the rendering decision changes a public contract or needs a recorded rationale.
