# CreateSupply virtual table experiment

**Keep the collection field and virtualize large tables.** This was the only build to meet all five [interaction targets](create-supply-performance.md) at both 100 and 500 products. No form library migration was needed.

## Production comparison

Medians in milliseconds from three repetitions. Lower is faster. The last column counts document elements after seeding, before moving to the middle. See [all 225 samples](create-supply-virtual.csv).

| Products | Build | Comment | Quantity | Add | Delete middle | Invalid finalize | Elements |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | indexed | <16 | 16 | 80 | 136 | 120 | 848 |
| 10 | collection | <16 | <16 | 24 | 24 | 56 | 848 |
| 10 | virtual | <16 | <16 | 24 | 24 | 56 | 848 |
| 50 | indexed | 16 | 24 | 272 | 760 | 600 | 3,248 |
| 50 | collection | <16 | 16 | 56 | 80 | 224 | 3,248 |
| 50 | virtual | <16 | <16 | 40 | 48 | 56 | 790 |
| 100 | indexed | 32 | 32 | 576 | 2,336 | 1,080 | 6,248 |
| 100 | collection | 16 | 16 | 88 | 136 | 424 | 6,248 |
| 100 | virtual | <16 | <16 | 48 | 48 | 56 | 790 |
| 250 | indexed | 72 | 72 | 1,432 | 32,856 | 5,080 | 15,248 |
| 250 | collection | 24 | 32 | 192 | 328 | 1,000 | 15,248 |
| 250 | virtual | <16 | <16 | 40 | 48 | 56 | 790 |
| 500 | indexed | 80 | 80 | 1,656 | 95,776 | 15,224 | 30,248 |
| 500 | collection | 48 | 56 | 416 | 680 | 2,096 | 30,248 |
| 500 | virtual | <16 | <16 | 48 | 56 | 56 | 790 |

The 100-row budgets are under 100 ms for each edit, 200 ms for add and delete, and 500 ms for invalid finalization. At 500 rows the edit budgets stay the same, add and delete must each take under 250 ms, and invalid finalization must take under 1,000 ms. No targets were assigned to the other sizes.

At 500 products virtualization reduced add latency by 88.5%, delete latency by 91.8% and invalid finalization latency by 97.3% relative to the collection build. The seeded DOM was 97.4% smaller. Each virtualized 500-row deletion and invalid finalization took 56 ms. Append samples were 56, 40 and 48 ms.

## Implementation

The indexed control is `df4e0d73`, the [single collection field](create-supply-collection.md) control is `2ace5c8c`, and the third build is on `codex/create-supply-virtual`. All three use TanStack Form 1.33.6. Only the last adds TanStack React Virtual 3.15.4.

CreateSupply opts into windowing above 30 rows. The cutoff keeps short lists simple and is a tuning choice. The Store hook measures variable row heights, uses stable product client IDs, and observes the document scroll position. The initial estimate is 65 px with four rows of overscan. Both endpoints and the focused row with its immediate neighbors stay mounted to support Tab traversal and the append flow. The editor remembers blur history across unmounts. The shared DataTable accepts an optional set of row positions and gaps while retaining the full model, selection, native table markup and logical row numbers. UpdateSupply used indexed fields in this experiment. See the [subsequent saved draft migration](update-supply-performance.md).

## Measurement and checks

- Store production builds, Next.js 16.5.2, local fixture backend, Chromium 147.0.7727.15 at 1440 × 900, one Playwright worker. All three builds ran sequentially using the [same actions](create-supply-performance.md). The harness scrolls to the middle before typing and again before opening the delete menu, and waits for the append control to settle. Scroll setup and menu opening are outside the timing windows.
- Each run verified comment and quantity values, append, the new length and removal of the intended client ID, then reseeded and confirmed a single rejected submission and the missing price error. The last row stays mounted, so a separate 100-row browser check put the only invalid price in an unmounted middle row. Submission failed, the error appeared when scrolled into view, and the corrected value and comment survived scrolling and resizing.
- The CSV records the longest matching Chromium Event Timing duration. A value of `<16` means no matching event reached the reporting threshold. Script and style/layout times are separate CDP window deltas. They are not additive parts of event duration. No timing includes network saves or initial seeding.
- The indexed worker stopped responding before the third 500-row seed. The third run completed in a fresh session against the same build. Indexed deletion samples were 95,776, 117,096 and 67,456 ms. Development checks also ran during some smaller indexed cases. Treat small differences cautiously. These are lab medians, not field INP or scroll frame-rate measurements.
- Verification covered 211 Store workflow tests, 33 UI table tests, 23 Chromium scenarios and the extra offscreen check. The new browser scenario adds 33 products through real controls, checks append visibility, Shift+Tab, blur errors and edits across remounts, then selects and deletes all 34 rows including the blank placeholder.
- Unmounted rows are absent from browser Find and the accessibility tree until rendered. Logical row counts and indices describe the full table. Screen-reader navigation and continuous scrolling on low-end devices were not measured.
