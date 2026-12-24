# CreateSupply performance handover

## Resume here

The benchmark used the code on `codex/create-supply-rendering` with the committed lockfile. Use a separate checkout for follow-up experiments to keep ongoing development isolated.

The next proposed experiment is an isolated React Hook Form comparison. No library migration, separate product store, virtualization or validation rewrite has been approved or implemented. Explain the reasoning and measurements before changing production behavior. Work in small educational steps. Keep UpdateSupply, CreateSurplus and the deployment plan outside the experiment.

## Changes covered by the baseline

- PR #189 upgraded Next.js to 16.5.2 and repaired test expectations.
- The rendering change isolated CreateSupply edits from table-wide updates and added a regression test for live totals. [CreateSupply](../apps/store/src/features/supplies/add/CreateSupply/CreateSupply.tsx) opts into narrow subscriptions in [SupplyEntries](../apps/store/src/features/supplies/shared/SupplyEditorForm/SupplyEntries.tsx). The table observes row identity and product selection. Cells and totals can update separately.
- Dependency changes to both app manifests and `pnpm-lock.yaml` upgrade TanStack React Form from 1.29.1 to 1.33.6. The manifests use `^1.33.6` and the lockfile resolves 1.33.6.
- Both apps passed type checks and production builds on the final dependency set. Vitest passed 2,120 Store and 138 Platform tests. Chromium passed 61 Store and 10 Platform tests on the final full runs. Store's first run had one short-viewport CreateTransfer timeout when a notification covered a button. Three isolated retries passed on each library version.

## Measured improvements

Each row compares medians within its own three-run browser experiment at 100 product rows. Compare only within a row. The earlier experiments used different setups from the populated-product baseline below, so avoid combining their percentages or attributing all later gains to one change.

| Change | Interaction | Before | After | Latency reduction |
| --- | --- | ---: | ---: | ---: |
| Isolate rendering | Type a row comment | 728 ms | 88 ms | 88% |
| Isolate rendering | Edit quantity | 864 ms | 184 ms | 79% |
| Upgrade TanStack Form | First invalid submission | 1,192 ms | 744 ms | 38% |
| Upgrade TanStack Form | Retry invalid submission | 560 ms | 536 ms | 4% |

## Current production-build baseline

Chromium 147, 1440 × 900, Store production build, isolated local fixture backend, TanStack Form 1.33.6. Values are milliseconds, median of three runs per operation. The initial 500-row run reached the six-minute limit. The missing samples were collected separately with a longer timeout.

| Products | Type | Quantity | Add | Remove middle | Finalize validation |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | <16 | 16 | 88 | 136 | 128 |
| 50 | 24 | 24 | 248 | 704 | 480 |
| 100 | 32 | 32 | 488 | 2,240 | 1,224 |
| 250 | 72 | 72 | 1,104 | 23,528 | 4,280 |
| 500 | 144 | 120 | 2,200 | 116,504 | 15,464 |
| **100 target** | <100 | <100 | <200 | <200 | <500 |
| **500 target** | <100 | <100 | <250 | <250 | <1,000 |

At 100 rows only editing met the targets. At 500 rows all five missed. No explicit targets were set for intermediate sizes.

### Reproduce the workload

1. Use a fresh test session and a production build. Seed N products outside the timing window. Supply valid header values and leave only the last unit price missing. The old harness finds the form through React internals and calls reset. Adapt this setup for each library without changing timed interactions.
2. Type four characters into the middle row comment and replace its quantity with 7. Record the slowest matching keyboard event per action via Chromium Event Timing. The reporting threshold is 16 ms.
3. Click Add another product to append a blank row. Open the middle product menu, then time Delete. This removes a product from N+1 rows, including the new placeholder. Exclude menu opening and product search.
4. Reseed the original N rows. Open the finalization dialog, time the confirmation click to next paint and verify a single invalid submission with a visible price error. Exclude network save time. Also check completion separately if future implementations defer work beyond the first paint.
5. Run serially, allow several minutes for large cases, and verify outcomes as well as latency. Use at least three repetitions. Compare a fresh TanStack control with the candidate under identical conditions.

Local evidence under `%TEMP%` may be cleaned up. The medians above are preserved here. Look for `ordero-scale18-comparison.csv`, `ordero-vcompare-Supply-benchmark.csv` and `ordero-supply-500/` containing `CreateSupply.csv`, `data.jsonl`, `last.jsonl`, `pw.cjs`, `scale.spec.cjs` and `remaining.spec.cjs`. The latter fills gaps and includes a position comparison. Do not blindly run both scripts against existing output files, which append samples.

## Why the remaining operations are slow

- **Deletion is the priority.** At 100 products, removing near the end took 624 ms versus 2,240 ms in the middle. React already uses stable client IDs. [Field names](../apps/store/src/features/supplies/shared/SupplyEditorForm/columns.tsx) still use array indexes. TanStack shifts metadata and revalidates subsequent fields when removing an entry. At 500 products the click handler took almost the entire interaction. The timing does not isolate each internal cost.
- **Submission** touches hundreds of fields. A separate synthetic TanStack core experiment at 100 rows reduced metadata recalculations from 510 to 8 and median time from 250 to 76 ms by reading untouched fields before batching writes. An outer batch alone did not help. Pre-touching changed subscriber notification order. This experiment was never applied to the app.
- **Rendering** still grows with row count. At 500 products there were 30,248 DOM elements. Adding took about 2,058 ms of script time versus 16 ms of style and layout. Virtualization may help mounting and editing, but needs separate measurement.

## Decision and next experiment

Prefer standard form-library behavior before taking ownership of a second form engine. Prototype React Hook Form with useFieldArray, narrow subscriptions and Controller where required by the existing controlled controls. Keep the same DataTable, selectors, NumericField, Zod rules and user-visible behavior. Stable React keys alone cannot eliminate indexed name changes. Measure before recommending migration.

Preserve [CreateSupply tests](../apps/store/src/features/supplies/add/CreateSupply/CreateSupply.test.tsx), [validation rules](../apps/store/src/features/supplies/shared/SupplyEditorForm/validations.ts) and [submission behavior](../apps/store/src/features/supplies/shared/SupplyEditorForm/hooks/useSubmitSupplyForm.ts). Check blur and live correction, fresh rows after submit, clearing a partial row, totals, selection, bulk deletion, pending locks, retry and server error mapping by submitted client ID. Ignore blank rows, reject partial rows, allow an empty draft and require a product for finalization. Enter defaults to draft.

If the comparison falls short, evaluate stable ID-based field paths within TanStack and measure virtualization separately. A feature-local product store remains a fallback because it requires owning error visibility, resets, dirty tracking and row lifecycle. Keep deployment planning separate.
