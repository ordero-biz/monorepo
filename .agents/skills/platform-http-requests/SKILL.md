---
name: platform-http-requests
description: Use when adding or changing HTTP request/response integrations in apps/platform, apps/store, or shared HTTP packages, including REST API helpers, Next.js route handlers, auth/session calls, backend proxy calls, TanStack Query useQuery hooks, mutations, cache invalidation, or tests for these flows.
---

# Platform HTTP Requests

Use this skill for HTTP and server-state work in `apps/platform`, `apps/store`,
and shared HTTP packages.

Also apply:

- `ts-react-conventions` for touched TypeScript and React files
- `ui-routine-conventions` when the request changes UI behavior or tests

## Read First

Before changing the HTTP/auth architecture, read:

- `docs/packages.md`
- `docs/http-auth.md`

Use the existing architecture unless the user explicitly asks for a redesign.

## Backend OpenAPI Spec (`ordero-openapi` MCP)

Before adding, changing, or reviewing backend endpoints, request/response DTOs,
query params, or route paths, inspect the live backend OpenAPI contract using
the `ordero-openapi` MCP server (`tools/openapi-mcp/server.mjs`):

- Use `search_endpoints` or `list_endpoints` to locate the exact backend path
  and HTTP method.
- Use `get_endpoint` (with `resolveRefs: true`, the default) to inspect query
  params, path params, request body, status codes, and response DTO shapes.
  Check `$resolvedFrom` (or pass `resolveRefs: false`) on `PATCH` endpoints
  that use Springdoc `PatchField*` wrapper schemas to verify each field's
  underlying value type.
- Use `get_schema` when inspecting shared/nested component DTO schemas.
- Use `refresh_spec` if the backend was just deployed and you need to bypass
  the 5-minute in-memory cache.
- Never guess backend field names, nullability, enum values, or query parameter
  names when the OpenAPI spec can verify them directly.

## Architecture Rules

- Browser code must not read, store, decode, or forward JWTs.
- JWTs live in the `ordero_access_token` HttpOnly cookie.
- Client components call same-origin `/api/*` routes.
- Next.js route handlers own cookie reads/writes and backend forwarding.
- Server-side backend requests attach `Authorization: Bearer <token>`.
- Use `BACKEND_API_URL` only from server-side code.
- Keep same-origin client route constants in `src/lib/client/api/path.ts`.
- Keep backend endpoint constants in `src/lib/server/api/path.ts`.
- Normalize backend failures into the shared `ApiError` shape.
- Use `ApiResult<T>` for client helper return values instead of throwing for ordinary HTTP failures.
- Keep known backend error-code copy in an app-owned catalog, such as
  `src/lib/constants/apiErrorCodes.ts`, unless the code contract is genuinely
  shared by multiple apps. Use a shared app resolver before showing mutation
  toasts or returning form-level errors. Unknown codes must fall back to
  `ApiError.message`, and field errors must remain available for field mapping.
- Keep shared HTTP/auth contracts in `@ordero/api-types`.
- Keep browser-safe request transport in `@ordero/api-client`.
- Keep Next.js server/BFF helpers in `@ordero/next-api`.
- Keep app-domain schemas, routes, form payloads, and feature request helpers app-owned unless multiple apps truly need them.
- Keep shared app-owned domain entity types outside feature folders when both
  features and request helpers need them, for example in
  `src/lib/domain/[resource].ts`; avoid making `src/lib` import from
  `src/features`.
- Keep request/response DTOs near the API helper when backend wire shapes
  differ from domain entities, and map DTOs to domain entities before returning
  them to feature code.
- Define create and update helper arguments as API DTOs, not feature form-value
  types. Form values can have UI-specific representations such as string ids;
  request DTOs must model the normalized backend contract and may serve
  non-form callers.
- Browser code must not import server-only packages such as `@ordero/next-api`.
- Keep app-wide client providers in `src/app/AppProviders.tsx`; add Query,
  toast, or other app-wide providers there instead of nesting parallel wrappers
  in layouts and pages.

## Adding A Client Request

For uncached calls:

- add or reuse a feature-facing request helper under
  `src/lib/client/api/[resource]/index.ts`
- call `apiFetch<T>()` from `@ordero/api-client`
- point it at a same-origin `/api/*` route
- return `ApiResult<T>`

Keep app-owned client request helpers resource-scoped, for example
`src/lib/client/api/auth/index.ts`, `src/lib/client/api/stores/index.ts`, or
`src/lib/client/api/attributes/index.ts`.

For authenticated backend REST calls:

- call an app-owned `CLIENT_BACKEND_PATHS` entry under `/api/backend/...` from
  the client
- let `app/api/backend/[...path]/route.ts` attach the Bearer token
- do not introduce direct browser calls to `BACKEND_API_URL`

For `PATCH` helpers:

- keep the API argument as a partial normalized DTO plus the resource id
- normalize and compare form values in the feature submit utility before
  calling the helper
- send only fields whose normalized values changed; treat an empty change set
  as a no-op rather than sending a PATCH
- model nullable update fields as `string | null` (or the applicable nullable
  DTO type) when `null` clears a persisted value; do not use an empty string as
  a clearing sentinel unless that is the explicit backend contract

## Adding A Cached Query Hook

Use TanStack Query only for server-state reads that should be cached.

Required shape:

- create a stable query key near the domain hook, using `as const`
- call a client API helper from the `queryFn`
- throw `result.error` only after receiving `{ ok: false }`
- keep auth-sensitive queries on `retry: false` unless there is a clear reason to opt in
- rely on `AppProviders` defaults before adding per-query options; the current
  default query behavior is `retry: false` and `staleTime: 60_000`

Do not use `useQuery` for writes, login, logout, or submit actions.

For reads that need both server prefetch and client reuse:

- put query keys and `queryOptions(...)` factories under
  `src/lib/query/[resource]/*` instead of inside a client hook
- let the query option accept a fetcher so server pages can pass a server-only
  fetcher and client hooks can pass the same-origin client helper
- keep server-only fetchers under `src/lib/server/*`; they may read the HttpOnly
  cookie and call backend helpers, but they must not be imported by client code
- in the server page, create a fresh query client with `makeQueryClient()`,
  `prefetchQuery(...)`, then render the client feature inside
  `HydrationBoundary` with `dehydrate(queryClient)`
- use the same query keys for SSR prefetch, client hooks, invalidation,
  removal, and cache seeding
- keep `getQueryClient()` in `AppProviders`; server code should use
  `makeQueryClient()` so request caches are not shared across users

## Adding A Mutation Or Write

For writes:

- use a direct client helper for TanStack Form submit actions that need field
  error mapping; use `useMutation` for button/menu/dialog writes such as logout,
  delete, archive, publish, and other non-form commands
- keep the underlying request uncached
- in mutation functions, unwrap `ApiResult`: return `data` for `{ ok: true }`
  and throw the normalized `ApiError` after `{ ok: false }`
- invalidate affected query keys after success
- after creating a new entity, invalidate the relevant list query key unless the
  new entity is deliberately seeded into every affected cached list
- seed query data when the mutation result is the new source of truth
- remove detail or child-resource queries when the mutation makes cached data
  invalid by definition, such as deleting the current entity
- keep navigation, dialog close/reset, query invalidation/removal, and route
  redirects in the workflow component or success callback, not hidden inside a
  generic request helper
- show mutation errors through the shared toast surface unless the failure maps
  to visible form fields
- keep form backend errors mapped into TanStack Form submit errors when applicable
- For a known backend `error.code`, resolve the user-facing message before
  showing the toast or returning a form-level error. Do not duplicate code-to-copy
  `switch` statements in individual features.

### Cache Invalidation Impact Map

Before implementing a successful write, identify every cached representation
that can show its result: details, resource lists, filtered or paginated lists,
selectors/comboboxes, and nested collections. Treat a collection as affected
when the changed entity is one of its rows.

For relationship-owned collections, identify the owners before and after the
write. Creation affects the new owner collection; an update or reparent can
affect both old and new owner collections; deletion affects the old owner
collection and normally makes the deleted entity's detail and nested caches
invalid by definition.

Use the mutation response for the post-write relationship. Use the pre-write
entity or submitted value for the prior relationship when the response no
longer contains it. Do not assume a top-level list invalidation refreshes a
child-resource key unless their key prefixes prove it.

Keep invalidation or cache seeding in the workflow or a narrow success callback.
Pass the smallest mutation result needed for this work through that callback.
Prefer exact known owner/child keys and established resource-list prefixes over
unscoped cache invalidation. Invalidate when a write can affect an unknown page,
filter, sort order, or nested result; seed only when the exact cache update is
complete and authoritative.

For auth:

- login should set or seed `authQueryKeys.session` when a session is returned
- logout should usually be a command-style `useMutation` and should clear or
  invalidate session-dependent queries after success
- route handlers should clear the auth cookie on token rejection

## Adding Route Handlers

When adding `/api/auth/*` or `/api/backend/*` behavior:

- keep token access server-side
- use helpers from `src/lib/server/fetch.ts` when possible; it wraps `@ordero/next-api`
- use `fetchBackendData<T>()` for typed app-owned JSON/text responses
- use `fetchBackendResponse()` when proxying raw backend responses
- return safe JSON to the browser, never the JWT
- clear `ordero_access_token` on backend `401` when the token is no longer trusted
- preserve request method, body, and search params when forwarding backend proxy calls
- pass browser request headers through `init.headers` when calling
  `fetchBackendResponse()`; do not add alternate header-forwarding arguments
- rely on `@ordero/next-api` to filter `init.headers` through
  `getForwardHeaders()` before backend fetch
- forward only intentional headers; the shared allow-list is `accept`,
  `content-type`, and `origin`
- forward `origin` because the backend uses it for tenant/domain resolution;
  do not add other browser headers unless they become explicit backend contracts
- use `parseBackendResponseData<T>()` for shared JSON/text response body parsing
  and avoid adding duplicate private body-parsing wrappers

## Adding Server Guards

Use server pages or layouts for auth redirects and protected route checks.

- Auth pages such as `/sign-in` and `/sign-up` should call the app-local
  `hasAuthenticatedServerSession()` wrapper and redirect authenticated users
  before rendering the form.
- Protected pages or route-group layouts should call the same wrapper and
  redirect unauthenticated users to `clientRoutes.signIn`.
- Do not move these checks into middleware or browser-only effects unless the
  routing architecture changes intentionally.
- Keep the app-local wrapper in `src/lib/server/authPageGuard.ts`; it delegates to
  `@ordero/next-api/authPageGuard`.

## Tests

Choose the smallest layer that proves the behavior:

- generic `apiFetch` transport/error behavior: `packages/api-client`, with
  mocked `fetch`
- feature-facing client request helpers:
  `src/lib/client/api/[resource]/index.test.ts`, covering the stable
  same-origin path, method, body, and result shape through `apiFetch`
- for optional PATCH fields, assert the serialized `null` clearing payload at
  the client-helper boundary; cover blank-create omission and unchanged-update
  no-ops in the owning submit utility
- shared server helpers: test package behavior in `packages/next-api` when the
  package behavior changes; keep app route-handler tests focused on app wiring
- header forwarding changes: cover `packages/next-api` allow-list behavior and
  focused route-handler tests that prove cookies and unsafe browser headers are
  not sent to the backend
- query hooks, form hooks, and components that call app-owned request helpers: mock the nearest app-owned request helper rather than `fetch`
- route handlers: Vitest with `NextRequest` and mocked nearest app-owned server request helper; mock backend `fetch` only when the route handler itself calls backend `fetch` directly
- server guards: test the server page or layout with a mocked app-local
  `hasAuthenticatedServerSession()` wrapper and assert the redirect/render
  decision
- form integration: Testing Library component tests
- routed browser flows: Playwright

Mock the closest app-owned request boundary that the unit under test depends on.
Outside the client request-helper tests themselves, do not mock a lower
transport layer when production code already wraps that layer in an app-owned
helper.

For Playwright tests that mock an app-owned route with `page.route()` or
`context.route()`, register the route before the user action that triggers it.
When the request contract is part of the behavior under test, also wait for the
request and assert stable contract details such as method and JSON body. Keep
these assertions focused on the same app-owned boundary being mocked.

Required coverage for new request flows:

- success response shape
- normalized backend error shape
- field error mapping when forms are involved
- Bearer header forwarding for authenticated backend calls
- cache seeding or invalidation when cached state is affected, including list
  invalidation after create flows; verify this at the cache/helper integration
  layer rather than in library-agnostic form tests
- for relationship changes, every affected old/new owner or child-resource key;
  a generic list invalidation alone is not sufficient coverage
- known error-code mappings and the fallback behavior for unknown codes when a
  mutation introduces or consumes backend error codes
- auth cookie clearing on backend `401` when relevant

## Validation

Run package checks when shared packages change:

```bash
pnpm --dir packages/api-types typecheck
pnpm --dir packages/api-client typecheck
pnpm --dir packages/next-api typecheck
```

For `apps/platform` or `apps/store`, run the smallest useful app set, usually:

```bash
pnpm --dir apps/[app] format
pnpm --dir apps/[app] typecheck
pnpm --dir apps/[app] test
```

Run E2E tests when route guards or routed browser flows change:

```bash
pnpm --dir apps/platform test:e2e
pnpm --dir apps/store test:e2e
```
