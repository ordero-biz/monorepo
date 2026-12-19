# CreateSupply single collection field experiment

The branch `codex/create-supply-collection` changes CreateSupply only. UpdateSupply still registers indexed fields. Both use the same controls. The production comparison uses the [original workload and targets](create-supply-performance.md) and a fresh control at `df4e0d73`. See the [150 individual measurements](create-supply-collection.csv).

## Production results

Each cell shows control → collection in milliseconds. Smaller is better. Values are medians of three runs, with a 16 ms Event Timing reporting threshold. An action below that threshold has no matching reported event.

| Products | Comment | Quantity | Add | Remove middle | Invalid finalize |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | <16 → <16 | 16 → <16 | 88 → 40 | 136 → 40 | 128 → 104 |
| 50 | 24 → 16 | 24 → 16 | 248 → 88 | 720 → 120 | 488 → 328 |
| 100 | 32 → 24 | 32 → 32 | 480 → 168 | 2,392 → 232 | 1,064 → 768 |
| 250 | 72 → 40 | 72 → 40 | 1,352 → 272 | 29,544 → 480 | 5,480 → 1,328 |
| 500 | 144 → 72 | 128 → 72 | 2,264 → 568 | 109,152 → 912 | 15,920 → 2,704 |

At 100 products, both edits and add pass. Deletion exceeds the 200 ms budget by 32 ms and invalid finalization exceeds 500 ms by 268 ms. At 500 products, both edits pass. Add and remove exceed 250 ms, and invalid finalization exceeds 1,000 ms. No intermediate targets were set.

The original published 500-row baselines were 144, 120, 2,200, 116,504 and 15,464 ms respectively. Against those numbers the candidate reduced middle deletion by 99.2% and invalid finalization by 82.5%. Against the fresh control those reductions were 99.2% and 83.0%.

## What changed

CreateSupply registers the ordered `supplyEntries` array as one TanStack field. Individual controls subscribe to their own values and error messages. Each change copies the array, replaces one entry, and checks the edited field. A blank entry clears sibling errors. Submission checks every nonblank row using the existing four validators and returns one error map keyed by client ID and field. Server errors go through the existing submitted-ID mapping first. Single and multiple deletions filter the array once and discard removed errors. The shared editable-row hook keeps the original indexed removal path for other editors.

The app still renders all products. No migration, virtualization, separate product store, delayed validation or change to the save format was introduced.

## Measurement notes

- Store production builds, Next.js 16.5.2, TanStack Form 1.33.6, Chromium 147.0.7727.15, 1440 × 900, local fixture backend, one Playwright worker. The two builds ran sequentially. Some development checks ran during the control, particularly at 250 rows. Small differences should be treated cautiously.
- The recovered harness seeded via form reset outside timing, checked the edited values, checked row count after append and removal, and verified one rejected attempt with a visible missing price. The action metric is the slowest matching Event Timing duration. The script and layout columns are CDP deltas over the measurement window and are not additive parts of event latency.
- The control worker stalled after the third 500-row deletion. The last validation was measured separately on the same running build using a fresh browser session and the same seed and confirmation action. The stalled worker was then stopped. All five candidate sizes completed in one run. The 500-row candidate deletion samples were 888, 920 and 912 ms. Validation samples were 2,536, 2,704 and 2,744 ms.
- These are lab observations for the specified interactions. They exclude network saves, initial mount, bulk-delete timing and many-error submission. They do not establish field INP.

## Decision

Keep the collection model in the experiment. Profile the remaining table renders and the cost of toggling submitting state before considering a form-library migration. Both builds had 30,248 DOM elements at 500 products. Candidate invalid finalization still spent a median 2,182 ms in script and 404 ms in style and layout. These numbers do not isolate React, TanStack or individual controls. Compare windowing the rows separately, with explicit checks for keyboard navigation, offscreen errors, append scrolling, selection and focus.
