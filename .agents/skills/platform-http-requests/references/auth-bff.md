# Auth and the Next.js backend boundary

Follow the owning app's `src/app/api` and `src/lib/server`. Compare `packages/next-api/src/{server,session,authPageGuard}.ts`. Platform handles owners including sign-up. Store handles employees.

- Browser code uses same-origin APIs. Keep `BACKEND_API_URL`, token reads and `@ordero/next-api` runtime imports server-side. Pass only safe session data to the browser. Never include the token in query data, logs or UI props.
- `app/api/backend/[...path]/route.ts` rejects a missing token before forwarding. Preserve method, path, search and request body. Pass request headers through `init.headers` to app `lib/server/fetch.ts`. Shared `getForwardHeaders` allows accept, content-type and origin for tenant resolution. The server sets Bearer auth. Do not forward raw browser cookies or client authorization.
- Both app wrappers export `fetchBackendResponse`. Return its successful raw response from the proxy. Parse typed bodies with `parseBackendResponseData<T>` from `@ordero/next-api/server` where the app owns the JSON/text contract. Preserve failure status and body. Clear rejected cookies on authenticated backend 401 in the response-owning handler.
- Auth routes validate incoming JSON and the backend token response. Use `setAuthCookie` for the HttpOnly cookie, return an `AuthSession` and seed `authQueryKeys.session` on success. Inspect `getServerSession` and `resolveServerSession` for missing, rejected and transient error paths. Honor `shouldClearAuthCookie`. Logout clears the cookie and dependent query state, seeds the anonymous session and redirects via `clientRoutes`.
- Use `lib/server/authPageGuard.ts` for server decisions. Auth pages call `hasAuthenticatedServerSession` and protected layouts use `requireAuthenticatedRoute`. Keep guards before protected rendering.

Test the changed boundary with `NextRequest` and the closest server helper mocked. Verify missing token, invalid payload, rejected token, upstream error, safe JSON, cookie changes, redirects and header filtering where relevant. Check shared helpers and both apps for a shared change.
