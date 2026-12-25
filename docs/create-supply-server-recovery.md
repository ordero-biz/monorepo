# CreateSupply server error recovery

This follow-up compares the virtual implementation at `ca0b575c` with the same editor after adding fallback notices and table-specific focus. See the [original comparison](create-supply-virtual.md) and [first recovery measurements](create-supply-recovery.md) for context.

## Production measurements

Medians in milliseconds over three repetitions at each size, with default windowing. Elements are counted after seeding. See [the sample data](create-supply-server-recovery.csv).

### Alternating builds

One worker measured each build at the two sizes with performance budgets. Each repetition ran both versions, reversing the order in the middle repetition. Both used the same 950 ms pre-seed wait.

| Products | Build | Comment | Quantity | Add | Delete middle | Invalid finalize | Elements |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | Before | 24 | 32 | 160 | 176 | 264 | 794 |
| 100 | After | 16 | 32 | 160 | 176 | 296 | 794 |
| 500 | Before | 16 | 32 | 168 | 192 | 272 | 794 |
| 500 | After | 16 | 24 | 168 | 192 | 248 | 794 |

Both builds met all median targets in the alternating comparison. Add and middle deletion medians matched at each size. Invalid finalization increased by 32 ms at 100 products and decreased by 24 ms at 500. With three samples per case, the results do not establish a consistent change in validation speed.

The earlier sequential run below exceeded the 100-product deletion budget (208 ms versus a target below 200 ms). Under alternating measurement both builds took 176 ms. The workload remains sensitive to machine conditions. Keep the sequential miss visible when evaluating release risk.

### Sequential batches

| Products | Build | Comment | Quantity | Add | Delete middle | Invalid finalize | Elements |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | Before | <16 | <16 | 24 | 32 | 72 | 851 |
| 10 | After | 16 | 24 | 88 | 112 | 296 | 851 |
| 50 | Before | <16 | <16 | 48 | 48 | 72 | 794 |
| 50 | After | 24 | 24 | 144 | 144 | 256 | 794 |
| 100 | Before | <16 | 16 | 48 | 56 | 72 | 794 |
| 100 | After | 24 | 32 | 176 | 208 | 256 | 794 |
| 250 | Before | <16 | <16 | 48 | 56 | 72 | 794 |
| 250 | After | 24 | 24 | 168 | 192 | 248 | 794 |
| 500 | Before | 16 | 32 | 128 | 120 | 200 | 794 |
| 500 | After | 16 | 24 | 160 | 200 | 256 | 794 |

## Interpretation

- Next.js 16.5.2 production builds used a local fixture backend and Chromium 147.0.7727.15 at 1440 × 900 with a single Playwright worker. The [same actions](create-supply-performance.md) check both edits, append, removal by ID and invalid finalization, including focus and viewport visibility for the missing price.
- Event Timing records the longest matching event through the next paint. `<16` indicates no matching event reached the reporting threshold. Script and layout durations are separate CDP window deltas. Seeding, preparation scrolls and network saves are outside the measurements. Server response time and assistive technology speech are outside this benchmark.
- The first control batch timed out during synthetic fixture setup at 100 products. The first revised batch did so at 50 and 100. The CSV retains these partial batches separately. The sequential table uses complete reruns only. The revised rerun waits an additional 950 ms before injecting data to let the editor initialize.
- Timings varied considerably between batches. For example, the unmodified 500-product control measured 72 ms and 200 ms for invalid finalization. Compare the results against the agreed budgets and avoid inferring causation from small samples.

## Behavior

The summary retains collection messages and labels row messages by current position. An invalid header gets first priority, followed by the first editable product error, then the summary. The browser check simulates server errors with an unrelated table before the supply table. It exercises a missing target, an offscreen field in row 50, and full-table mode. See the [form conventions](forms.md#large-editable-collections) for message lifetime and focus behavior.
