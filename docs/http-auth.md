# HTTP and Auth Architecture

`apps/platform` and `apps/store` use a BFF-style HTTP architecture for
authenticated REST requests. The browser never reads the JWT directly. Next.js
route handlers own the token cookie and forward authenticated requests to the
backend with a Bearer header. Server-rendered auth pages and protected route
groups reuse the same backend validation rules through shared server helpers
instead of relying on middleware redirects.

## Boundaries

```mermaid
flowchart LR
  browser["Browser UI"]
  authPage["Server auth pages<br/>/sign-in and /sign-up"]
  protectedPage["Protected pages/layouts<br/>route groups and server pages"]
  clientApi["Client request helpers<br/>src/lib/client/api/*"]
  clientFetch["@ordero/api-client<br/>apiFetch()"]
  query["TanStack Query<br/>Providers + auth queries"]
  nextApi["Next.js route handlers<br/>/api/auth/* and /api/backend/*"]
  cookie["HttpOnly cookie<br/>ordero_access_token"]
  session["@ordero/next-api<br/>server-session helpers"]
  serverApi["@ordero/next-api<br/>server REST helpers"]
  types["@ordero/api-types<br/>ApiResult, ApiError, AuthSession"]
  backend["REST backend<br/>BACKEND_API_URL"]

  authPage --> session
  protectedPage --> session
  browser --> clientApi
  browser --> query
  query --> clientApi
  clientApi --> clientFetch
  clientFetch --> nextApi
  nextApi --> cookie
  nextApi --> session
  session --> serverApi
  nextApi --> serverApi
  clientFetch --> types
  session --> types
  serverApi --> types
  serverApi --> backend
```

Key rules:

- Client components call same-origin `/api/*` routes.
- The JWT is stored in the `ordero_access_token` HttpOnly cookie.
- Server route handlers read the cookie and attach `Authorization: Bearer ...`.
- Server auth pages use the shared `getServerSession()` helper before render.
- Protected pages and layouts use the same server-session guard before render.
- Cached reads use TanStack Query. Server-prefetched reads should hydrate the
  same query keys used by client hooks.
- Client helpers for writes stay uncached and return `ApiResult`. TanStack Form
  submit actions call those helpers directly so backend field errors can map
  into the form. Non-form commands such as logout, delete, archive, or publish
  should usually wrap the same helper in `useMutation`.
- App-owned request helpers and route handlers may use local wrappers under
  `src/lib/server/*` and `src/lib/client/*`, but shared transport behavior lives in
  `@ordero/api-client`, `@ordero/api-types`, and `@ordero/next-api`.

## Core Schemas

Shared auth/result/error contracts live in `@ordero/api-types`. App-specific
user and payload types stay in each app.

```ts
type AuthUser = {
  id?: string;
  email?: string;
  name?: string;
  [key: string]: unknown;
};

type AuthSession = SharedAuthSession<AuthUser>;

type ApiError = {
  status: number;
  message: string;
  code?: string;
  details?: Record<string, unknown>;
};
```

## Backend Error-Code Mapping

The backend returns RFC 9457 (`ProblemDetail`) error payloads with `status`,
`title`, `detail`, `instance`, `code`, and optional `details`. Both
`@ordero/api-client` (client) and `@ordero/next-api` (server) normalize the
transport envelope consistently without coupling the two packages:

- `message` prefers `detail`, then `message`, `title`, and HTTP `statusText`
- `code` preserves the machine-readable backend error code
- `details` preserves non-empty structured backend error context untouched

Keep form-specific error interpretation out of `@ordero/next-api` and
`@ordero/api-client`. In Store, each app keeps its code and message catalogs in
`src/lib/constants/apiErrorCodes.ts` (`API_ERROR_CODES` / `API_ERROR_MESSAGES`
for top-level codes and `API_FIELD_ERROR_CODES` / `API_FIELD_ERROR_MESSAGES`
for `VALIDATION_ERROR` field codes) and maps `ApiError` into inline field errors
or toasts via `mapApiFormError` (`src/lib/utils/form/error/mapApiFormError.ts`).

When a code is unknown or has no user-facing mapping, fall back to
`ApiError.message`.

Server-side session resolution uses a separate internal result shape:

```ts
type ServerSessionResult<TUser = unknown> =
  | {
      ok: true;
      session: AuthSession<TUser>;
      shouldClearAuthCookie: boolean;
    }
  | {
      ok: false;
      error: ApiError;
      shouldClearAuthCookie: false;
    };
```

## Sign-In Flow

The sign-in form submits credentials through the client API. The backend returns
a token, but the browser only receives safe session data.

```mermaid
sequenceDiagram
  participant User
  participant Form as SignInForm
  participant Client as signIn()
  participant Route as POST /api/auth/sign-in
  participant Backend as POST /api/v1/platform/owners/login
  participant Cookie as HttpOnly cookie
  participant Query as Session query cache

  User->>Form: Submit email and password
  Form->>Client: signIn(credentials)
  Client->>Route: POST /api/auth/sign-in
  Route->>Backend: POST /api/v1/platform/owners/login
  Backend-->>Route: token + optional user
  Route->>Cookie: Set ordero_access_token
  Route-->>Client: AuthSession without token
  Client-->>Form: ApiResult<AuthSession>
  Form->>Query: setQueryData(authQueryKeys.session)
  Form-->>User: Keep email and clear password
```

Failure behavior:

- invalid JSON returns `400`
- backend errors are normalized as `ApiError`
- backend validation and field-targeted errors are mapped back into TanStack Form via `mapApiFormError`
- backend form-level errors are shown through the shared toast surface
- a missing `token` from the backend returns `502`

## Logout Flow

Logout is local-only for both the platform and store apps. It clears the local
auth cookie without calling a backend logout service, then the client redirects
the user to `/sign-in`.

```mermaid
sequenceDiagram
  participant UI as Client UI
  participant Client as logout()
  participant Route as POST /api/auth/logout
  participant Cookie as HttpOnly cookie

  UI->>Client: logout()
  Client->>Route: POST /api/auth/logout
  Route->>Cookie: Clear ordero_access_token
  Route-->>Client: { authenticated: false }
  Client-->>UI: signed-out session state + redirect to /sign-in
```

## Session Read and Cache Flow

Session state is the first cached read. The query calls the same-origin session
route, which delegates token validation to the shared `getServerSession()`
helper.

```mermaid
sequenceDiagram
  participant UI as Client UI
  participant Query as useSessionQuery()
  participant Client as getSession()
  participant Route as GET /api/auth/session
  participant Cookie as HttpOnly cookie
  participant Session as getServerSession()
  participant Backend as GET /me

  UI->>Query: Read session
  Query->>Client: getSession()
  Client->>Route: GET /api/auth/session
  Route->>Cookie: Read ordero_access_token
  Route->>Session: getServerSession(token)
  alt no token
    Session-->>Route: signed-out session
    Route-->>Client: { authenticated: false }
  else token exists
    Session->>Backend: GET /me with Bearer token
    alt backend accepts token
      Backend-->>Session: AuthUser
      Session-->>Route: authenticated session
      Route-->>Client: { authenticated: true, user }
    else backend returns 401
      Session-->>Route: signed-out session + clear cookie
      Route->>Cookie: Clear ordero_access_token
      Route-->>Client: { authenticated: false }
    else backend returns other error
      Session-->>Route: ApiError
      Route-->>Client: ApiError with backend status
    end
  end
  Client-->>Query: AuthSession or ApiError
  Query-->>UI: cached session result
```

Caching rules:

- default query `staleTime` is `60_000`
- query retries are disabled by default
- the session key is `authQueryKeys.session`
- login seeds the session cache after success

## Shared Package Roles

- `@ordero/api-types` owns `Token`, generic `AuthSession<TUser = unknown>`,
  `ApiError`, and `ApiResult<T>`.
- `@ordero/api-client` owns browser-safe `apiFetch<T>()` behavior and client
  RFC 9457 error normalization.
- `@ordero/next-api` owns server-only backend fetch (`sendBackendRequest`,
  `fetchBackendResponse`), server RFC 9457 error normalization, auth cookie,
  token, session-resolution, and auth-page guard primitives.
- Apps own domain request helpers, route constants, form payloads, user shapes,
  and feature-specific backend resource types.

See `docs/packages.md` for the package boundary reference.

## Authenticated Backend Request Flow

Feature code should call `/api/backend/*` when it needs authenticated REST data
from the backend. Keep feature-facing request helpers under
`src/lib/client/api/[resource]/index.ts` and use the generic `apiFetch()`
transport/error-normalization helper from `@ordero/api-client`.

Keep request DTOs next to the API helper rather than deriving them from feature
form-value types. For partial updates, feature submit utilities normalize and
compare form values, then call the helper with only changed DTO fields.

```mermaid
sequenceDiagram
  participant UI as Client UI
  participant Helper as client request helper
  participant Fetch as apiFetch()
  participant Proxy as /api/backend/[...path]
  participant Cookie as HttpOnly cookie
  participant Server as sendBackendRequest()
  participant Backend as REST backend

  UI->>Helper: getStores() or another request helper
  Helper->>Fetch: apiFetch('/api/backend/...')
  Fetch->>Proxy: Same-origin request
  Proxy->>Cookie: Read ordero_access_token
  alt no token
    Proxy-->>Fetch: 401 Authentication required
  else token exists
    Proxy->>Server: sendBackendRequest(path, init with headers/body, search, token)
    Server->>Backend: Forward filtered headers with Bearer token
    Backend-->>Server: REST response
    alt backend returns 401
      Server-->>Proxy: raw 401 Response
      Proxy->>Cookie: Clear ordero_access_token
      Proxy-->>Fetch: raw 401 Response
    else backend returns any other status (2xx/4xx/5xx)
      Server-->>Proxy: raw Response
      Proxy-->>Fetch: original status, headers, and raw body
    else network failure
      Server-->>Proxy: normalized 500 ApiError
      Proxy-->>Fetch: 500 ApiError JSON
    end
  end
  Fetch-->>Helper: ApiResult (error parsed once on client)
  Helper-->>UI: domain result
```

Forwarding rules:

- supports `GET`, `POST`, `PUT`, `PATCH`, and `DELETE`
- preserves backend response status codes, headers, and raw JSON error bodies
  (such as RFC 9457 `ProblemDetail`) so `apiFetch()` parses errors once on the
  client without losing fields in the proxy
- preserves query string search params
- forwards only selected headers: `accept`, `content-type`, and `origin`
- forwards `origin` intentionally because the backend uses it for
  tenant/domain resolution; do not add other browser headers unless they become
  explicit backend contracts
- route handlers pass request headers through `init.headers`; `sendBackendRequest()`
  and `fetchBackendResponse()` always filter them through `getForwardHeaders()`
  before calling the backend
- do not create alternate forwarding inputs that can bypass the shared
  `FORWARDED_HEADER_NAMES` allow-list
- forwards bodies for non-`GET` and non-`HEAD` methods
- never forwards browser-readable JWT state because the browser cannot read the
  HttpOnly cookie

## Server-Prefetched Query Flow

Use server prefetch for protected detail pages or other first-render data that
should be available before the client feature hydrates. Keep the cache contract
shared between server and client rather than duplicating fetch logic inside the
page.

```mermaid
sequenceDiagram
  participant Page as Server page
  participant Query as per-request QueryClient
  participant ServerHelper as server resource helper
  participant Cookie as HttpOnly cookie
  participant Backend as REST backend
  participant Client as Client feature

  Page->>Query: makeQueryClient()
  Page->>Query: prefetchQuery(shared query options)
  Query->>ServerHelper: getServerResource(id)
  ServerHelper->>Cookie: Read ordero_access_token
  ServerHelper->>Backend: GET resource with Bearer token
  Backend-->>ServerHelper: Resource data or ApiError
  ServerHelper-->>Query: ApiResult
  Page-->>Client: HydrationBoundary(dehydrate(queryClient))
  Client->>Query: useQuery(same query key)
```

Required shape:

- put query keys and `queryOptions(...)` factories under
  `src/lib/query/[resource]/*`
- have query options accept a fetcher so server pages and client hooks share the
  same keys, stale behavior, and `ApiResult` unwrapping
- keep browser helpers under `src/lib/client/api/*`; they call same-origin
  `/api/backend/*` paths through `apiFetch()`
- keep server prefetch helpers under `src/lib/server/*`; they may read the
  HttpOnly cookie and call server-only backend helpers
- server pages create a fresh `makeQueryClient()`, call `prefetchQuery(...)`,
  then render a client feature inside `HydrationBoundary`
- client providers use `getQueryClient()` from `src/app/AppProviders.tsx`; do
  not reuse a browser singleton for server prefetch

Use the same query keys for reads, SSR prefetch, invalidation, cache seeding,
and `removeQueries()`. After deleting an entity, remove its detail and child
resource queries, invalidate the affected list, then navigate away from pages
that can no longer render that entity.

## Write And Mutation Flow

Backend writes remain uncached. Choose the caller shape based on the UI:

- TanStack Form submit actions call client helpers directly so backend
  `ApiError` (`code` and `details`) can be mapped into form submit errors via
  `mapApiFormError`.
- Non-form commands such as logout, delete, archive, publish, or one-click state
  changes should usually wrap the same client helper in `useMutation`.
- Mutation functions unwrap `ApiResult`: return `data` for `{ ok: true }` and
  throw the normalized `ApiError` after `{ ok: false }`.
- Workflow components own dialog close/reset, route navigation, and query
  invalidation/removal after success.
- Hooks that wrap `useMutation` may own loading state and toast errors, but
  should expose narrow callbacks such as `onDeleted` or `onUpdated` for
  workflow side effects.
- Auth mutations such as logout should clear, invalidate, or seed
  `authQueryKeys.session` and any session-dependent query state after success.

### Success Callbacks And Cache Ownership

Keep the form hook's `onUpdated` or mutation hook's `onDeleted`/`onActivated`
callback when it delegates success handling to the workflow. The workflow uses
that callback to close/reset the dialog, update caches, or navigate. This does
not require exposing another callback through the dialog, trigger, header, and
detail page.

For update and publish flows, give each affected query one owner for refreshing
its data. When the workflow's awaited `invalidateQueries(...)` already
refetches the active entity query, do not also pass `onUpdated={() => refetch()}`
from the parent. Invalidate affected list, detail, and nested collection keys
at the workflow layer without adding a second refresh for the same query.

Expose a dialog-level success callback only when a consumer has additional
workflow work, such as clearing table selection, updating a local form
baseline, or navigating. Remove callback props and forwarding code when their
only purpose is a duplicate refetch.

For deletion, remove the deleted entity's detail and child-resource caches,
invalidate affected collections, and navigate away if the current page
requires that entity. Do not refetch its deleted detail. Keep an `onDeleted`
callback when it clears parent-owned selection; clear that selection and close
the confirmation dialog after deletion succeeds, without waiting for the list
refresh to finish.

## Auth Page Guard Flow

Auth-page redirects happen in the server page layer, not in `proxy.ts`.
`/sign-in` and `/sign-up` call `hasAuthenticatedServerSession()`, which reads
the cookie through `next/headers` and reuses `getServerSession()`.

```mermaid
sequenceDiagram
  participant Browser
  participant Page as /sign-in or /sign-up page
  participant Cookie as next/headers cookies()
  participant Session as getServerSession()
  participant Backend as GET /me

  Browser->>Page: Request auth page
  Page->>Cookie: Read ordero_access_token
  Page->>Session: getServerSession(token)
  alt valid token
    Session->>Backend: GET /me with Bearer token
    Backend-->>Session: AuthUser
    Session-->>Page: authenticated session
    Page-->>Browser: redirect('/')
  else no token or backend 401
    Session-->>Page: signed-out session
    Page-->>Browser: render auth page
  else backend error
    Session-->>Page: ApiError
    Page-->>Browser: render auth page
  end
```

Current guard behavior:

- authenticated users are redirected away from `/sign-in` and `/sign-up`
- stale cookies do not block access to auth pages
- backend outages do not block auth-page rendering

## Protected Route Guard Flow

Protected app routes are guarded in the server page or layout that owns the
route. The guard should call the app-local `hasAuthenticatedServerSession()`
wrapper and redirect unauthenticated users to the app-owned sign-in route.
Examples in this branch include platform store pages and the store app
`(protected)` route group layout.

```mermaid
sequenceDiagram
  participant Browser
  participant Page as Protected page/layout
  participant Guard as hasAuthenticatedServerSession()
  participant Cookie as next/headers cookies()
  participant Session as getServerSession()
  participant Backend as GET /me

  Browser->>Page: Request protected route
  Page->>Guard: Check server session
  Guard->>Cookie: Read ordero_access_token
  Guard->>Session: getServerSession(token)
  alt valid token
    Session->>Backend: GET /me with Bearer token
    Backend-->>Session: AuthUser
    Session-->>Page: authenticated
    Page-->>Browser: render protected content
  else no token, stale token, or backend error
    Session-->>Page: unauthenticated
    Page-->>Browser: redirect('/sign-in')
  end
```

Current protected-route behavior:

- protected route checks live in server pages or layouts, not middleware
- unauthenticated users are redirected to the app-owned sign-in route
- platform currently guards store pages individually
- store currently guards the `(protected)` route group layout

## Error Shape

Client helpers (`@ordero/api-client`) and server helpers (`@ordero/next-api`)
normalize backend RFC 9457 (`ProblemDetail`) failures into `ApiError`.

```mermaid
flowchart LR
  backendError["Backend error response"]
  normalize["@ordero/api-client getApiError()<br/>or @ordero/next-api getApiErrorFromResponse()"]
  apiError["ApiError<br/>status, message, code?, details?"]
  form["mapApiFormError() + applyMountedFormErrors()<br/>TanStack Form errors & toast"]
  client["Client caller"]

  backendError --> normalize
  normalize --> apiError
  apiError --> form
  apiError --> client
```

`details` is optional and shaped as `Record<string, unknown>`, preserving raw
structured backend context untouched across the transport layer. Form submit
actions interpret `code` and `details` on the client via `mapApiFormError`, and
form hooks call `applyMountedFormErrors` (which wraps `splitMountedFormErrors`
and `setErrorMap`) so errors targeting unmounted or unrendered fields fall back
to a toast instead of failing silently.

## Review Checklist

- Start with `@ordero/api-types` and the app-local `src/lib/server/types.ts` to
  confirm shared vs app-owned shapes.
- Review `@ordero/next-api` and the app-local `src/lib/server/session.ts` for
  session resolution and cookie-clear decisions.
- Review `@ordero/next-api` and the app-local `src/lib/server/fetch.ts` for
  backend URL handling, Bearer header logic, cookie helpers, error
  normalization, body parsing through `parseBackendResponseData()`, and
  filtered raw-response forwarding.
- Review `@ordero/api-client` for browser-side request serialization and
  `ApiError` normalization.
- Review `src/lib/client/api/path.ts` and `src/lib/server/api/path.ts` for
  app-owned route constants and repeated path strings.
- Review resource modules under `src/lib/client/api/*` for feature-facing
  same-origin request helpers.
- Review `/api/auth/*` route handlers for cookie ownership and safe session
  responses.
- Review `src/lib/server/authPageGuard.ts` and the auth pages for redirect
  decisions before render.
- Review protected pages and route-group layouts for the same server-session
  guard before render.
- Review `/api/backend/[...path]` for request forwarding and 401 cleanup.
  Forward browser request headers through `init.headers` only; the shared
  helper must own header filtering.
- Review the relevant feature form or query hook for the current integration.
