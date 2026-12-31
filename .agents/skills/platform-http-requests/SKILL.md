---
name: platform-http-requests
description: Implement or check Ordero backend integrations in Store, Platform and shared HTTP packages. Covers live OpenAPI verification, DTOs, Next.js BFF and auth, TanStack Query hydration, mutations and cache updates.
---

# Ordero HTTP and server state

## Verify the contract first

Before implementing **or reviewing** backend calls, DTOs, query parameters or paths, inspect live `ordero-openapi` MCP as required by `AGENTS.md`.

1. Locate the operation with `search_endpoints` or `list_endpoints`. Inspect `get_endpoint` with the exact backend method and path, without the browser proxy prefix. Check security, path/query parameters, defaults, repeated parameters, body media type, required fields, nullability, success statuses and response shape.
2. Follow nested types through `get_schema`. For Springdoc `PatchField*` inspect `$resolvedFrom` or use `resolveRefs: false`. A wrapper's presence flags alone do not establish JSON encoding or clearing semantics. Compare descriptions, existing serialized request tests and confirmed behavior. Check array items, numeric precision, IDs and returned status/version separately.
3. Use `refresh_spec` after a deployment or suspected stale result. If the service is unavailable, follow [MCP setup](../../../docs/openapi-mcp.md), retry and report the unverified part. If sources conflict, state the precise difference. Avoid invented fields, silent conversion or claiming an undocumented runtime outcome. Continue independent work. Inspect the contract without issuing production writes.

## Trace the request

Paths are relative to the app's `src`. See [package boundaries](../../../docs/packages.md) and [HTTP and auth](../../../docs/http-auth.md).

| Owner | Responsibilities |
| --- | --- |
| `@ordero/api-types` | Shared `ApiResult<T>`, `ApiError`, `AuthSession` and token types |
| `@ordero/api-client` | Browser-safe `apiFetch<T>`, JSON object serialization, no-store transport, and client RFC 9457 response/error parsing |
| `@ordero/next-api` | Server-only backend fetch (`sendBackendRequest`, `fetchBackendResponse`), server RFC 9457 error parsing, header filtering, cookie and session helpers |
| App | Routes, resource constants, request helpers, domain models, wire DTOs, query keys and user-facing errors |
| Feature | Form values, payload mapping, business decisions, cache and navigation effects |

- In `lib/client/api/<resource>/index.ts` use `apiFetch<T>` with same-origin constants from `lib/client/api/path.ts`. Use `CLIENT_AUTH_PATHS` for app auth and `CLIENT_BACKEND_PATHS` for proxied REST. Store uses `tokenizePath` for encoded IDs and `lib/utils/url.ts` for query serialization. Keep route IDs out of the body unless required there. Check bulk versus single payloads and empty responses.
- Return `ApiResult<T>`. The generic type does not validate JSON. Preserve `status`, `message` (preferring RFC 9457 `detail`), `code`, and raw `details`. Keep form-specific `details` parsing out of `@ordero/next-api` and `@ordero/api-client`. In Store resolve known codes through `lib/utils/apiError.ts` and `lib/constants/apiErrorCodes.ts` (`API_ERROR_CODES` and `API_FIELD_ERROR_CODES`), falling back to `message`, and map form errors via `lib/utils/form/error/mapApiFormError.ts`.
- Keep Store resource models under `lib/domain/<resource>`. Keep different wire shapes near their helper, map at the boundary and keep `lib` independent of feature form types. A type-only import such as `PaginatedResponse` from `lib/server/types.ts` introduces no runtime dependency.
- For cookies, sessions, guards, server fetch and proxy changes use [auth and BFF](references/auth-bff.md).

## Cached reads

For decisions about prefetching, streaming or recovery, see [Next.js rendering](../nextjs-rendering/SKILL.md#trace-data-and-recovery).

Use `features/stores/list` and `lib/hooks/stores/useStoresQuery.ts` for Platform's client-only list. For Store prefetch follow `lib/query/transfers`, `lib/hooks/transfers` and `app/(protected)/warehouse/transfers/page.tsx`.

1. Define stable `as const` keys for the resource, normalize IDs consistently and include all variable inputs affecting the result. Separate list, detail, child, summary and infinite option shapes. Share `queryOptions` factories with injected fetchers. Unwrap `ok` to data and throw `result.error` on failure.
2. In Store `lib/server/api/<resource>/index.ts` read the auth cookie server-side, handle missing token, use backend constants from `lib/server/api/path.ts`, app `fetchBackendResponse` and shared `parseBackendResponseData<T>`. Match browser request parameters exactly.
3. Create a fresh `makeQueryClient()` per server page and await `prefetchQuery` for needed data. Dehydrate only data authorized for the browser and pass the state to `HydrationBoundary` around the feature. Client hooks use the same options and normalized inputs with the same-origin fetcher. Keep the browser client stable in `AppProviders`. Defaults disable retry and use 60 seconds of freshness. Justify overrides such as always refreshing a versioned draft on focus.
4. Cover client loading/error/retry even after prefetch. Check hydration for duplicate requests, wrong filters and stale keys. For pagination use [feature-list-pages](../feature-list-pages/SKILL.md).

## Writes and verification

Use direct submit actions for [forms](../feature-form-architecture/SKILL.md) that map field errors. For non-form commands use `useMutation` with pending UI, throw normalized failures and handle recovery. Keep writes uncached. Compare normalized initial and submitted values for PATCH. Distinguish omission, supported null clearing, unchanged no-op, required version metadata and explicit commands.

After a successful write apply [the cache impact check](references/cache-impact.md). Keep navigation, close/reset and cache reconciliation in the workflow or narrow success callback. Await required work once. Verify failures cannot run success effects.

Use [workflow tests](../workflow-tests/SKILL.md) for serialized contracts, query errors, hydration and affected consumers. If changing the MCP server itself, run `node --test tools/openapi-mcp/server.test.mjs`.
