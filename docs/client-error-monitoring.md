# Ordero monitoring MVP

## Decision

Start with **one Vercel project, one NestJS app and one managed Neon Postgres database**. Put the service in `apps/monitoring` in this monorepo and deploy it independently from Store and Platform. Give it its own hostname. The same NestJS app accepts events, serves the staff dashboard and exposes a read-only JSON API. Store and Platform send events directly to that hostname. The team provisions resources through Vercel and Neon.

Vercel supports deploying NestJS as a single function. Neon is available through the Vercel Marketplace. Connect the database credentials only to the monitoring service, use a pooled connection, and place compute near the database. [NestJS on Vercel](https://vercel.com/docs/frameworks/backend/nestjs) · [Vercel storage integrations](https://vercel.com/docs/marketplace-storage) · [Neon connection pooling](https://neon.com/docs/connect/connection-pooling)

## One event from click to dashboard

1. A Store handler calls `monitor.track('product.save.clicked', context)`. The browser helper creates an event ID and immediately returns control to the UI. If the save fails, the handler sends a second event with the same interaction ID. The click is useful on its own when the save succeeds.
2. The helper batches small events to the proposed `POST /v1/events` endpoint with product credentials omitted. NestJS validates the project’s publishable write key, enforces size and rate limits, checks fields against an allowlist and inserts the batch in one transaction. A unique constraint on project and event ID makes retries safe. Send success only after the transaction commits.
3. A staff member opens the monitoring dashboard, finds the click and selects its interaction ID. The timeline shows the corresponding failure, the component, release and observed response. An automation can fetch the same records through a project-scoped read token and link to the same event detail page.

## Data and dashboard

Start with one telemetry table, `events`. Store project, event ID, kind, name, release, environment, receipt and occurrence times, pseudonymous client/session IDs, interaction ID and error fingerprint in typed columns. Use a bounded JSONB field for approved diagnostic properties. Index by project/time, project/session/time and project/fingerprint/time. Compute issue counts over a bounded time window in SQL.

| Evidence | Example and collection rule |
| --- | --- |
| UI action | Stable action name, route template and component, such as `product.save.clicked`, `/products/[id]` and `ProductEditor`. |
| Affected client | Rotating browser ID, session ID, browser family and version, coarse device class. An app may supply an opaque customer reference for authorized staff lookup. Treat browser-supplied identity as reported context. |
| Error location | Sanitized exception type, message, bounded stack and release/build ID. Preserve generated file, line and column. Use private release source maps when engineers need original TypeScript lines. |
| HTTP evidence | Operation, method, endpoint template, duration, actual HTTP status, safe error code and explicitly approved request/response fields. A rejected fetch has no response status. Exclude raw bodies, cookies, credentials, form values and query strings in both the client and service. |

Give the service its own **server-rendered dashboard**. NestJS renders HTML for ordinary links and filter forms. This keeps the first release to a single deployment.

| View | What the user gets |
| --- | --- |
| Events | A chronological list filterable by time, app, release, kind and name. A click on a row opens its detail and session timeline. |
| Errors | Failures grouped by operation/error code or exception type and in-app frame, with occurrences, affected browser IDs, and first/last seen. Each group links to its supporting events. |
| Event detail | A permanent link with route, component, safe payload, stack, HTTP evidence and related actions. An engineer and an agent can cite the same event ID. |

Protect dashboard and read routes with staff sign-in or scoped agent credentials. Public write keys only select the intake project. Configure allowed browser origins and per-project quotas. Keep query results scoped to authorized projects and pages containing event data out of shared caches. Use the same query code for HTML and JSON. Start automation with cursor-based polling of the read API in receipt order with a stable tie-breaker and overlap/deduplication by event ID.

## Reliability and operating costs

Postgres is the durability boundary. On a transient write failure, respond with a retryable error. Clients keep a small bounded in-memory buffer and retry with backoff using the original event IDs. Product actions continue during a monitoring outage. Events still buffered when a tab closes can be lost. This tradeoff fits diagnostic telemetry. If accepting events throughout a database outage becomes a requirement, introduce a durable queue at that point.

Start with selected clicks, errors and a proposed 14-day retention window. Use a daily authenticated cleanup endpoint invoked by Vercel Cron to expire old records in bounded batches. Choose a Neon plan with a recovery window that meets the team's needs and verify a restore before production. Track accepted events per day, stored bytes, ingest failures and dashboard latency. Event selection and retention are the first cost controls. [Vercel scheduled tasks for NestJS](https://vercel.com/docs/frameworks/backend/nestjs)

## Delivery steps

1. **Prove the direct path.** Create the NestJS project, database migration, intake endpoint and authenticated event list. Send one Store click from a deployed preview and find it in the dashboard. Resend the same event ID and verify one row.
2. **Make a failure diagnosable.** Add the shared browser helper, instrument a single Save action, implement the error and detail views, and test a real HTTP response and a network failure. Verify sensitive fixture values are absent from storage and logs.
3. **Enable automation and roll out.** Expose bounded, paginated JSON reads, give an agent a read-only credential and have it identify the same failed attempt as a human. Test database unavailability, retention and restore, then enable Platform. Use measured volume and query latency to decide when further infrastructure is worthwhile.
