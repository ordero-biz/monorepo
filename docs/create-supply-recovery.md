# CreateSupply validation recovery

The [previous virtual implementation](create-supply-virtual.md) rejected invalid submissions even when the user could see no error. CreateSupply now reports how many products have errors, prioritizes invalid header fields, then mounts, scrolls to and focuses the first invalid product control. The summary button navigates directly to the product. Editing a field updates the count without moving focus to the next error.

Above 30 rows, **Show all products** makes every row available to browser Find and assistive technology. Switching back restores virtualization. The complete table can be expensive at large sizes. All timings below use the default mode.

## Production measurements

Each line reports medians in milliseconds across three repetitions. The control is a fresh production build of `aad153fa`. A and B are consecutive measurement batches on the same final build. The [raw samples](create-supply-recovery.csv) also include the intermediate implementation that pinned already mounted rows. The final implementation requests an extra mount only if needed.

| Products | Build | Comment | Quantity | Add | Delete middle | Invalid finalize | Elements |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | Control | <16 | <16 | 24 | 24 | 64 | 848 |
| 10 | A | 16 | <16 | 32 | 32 | 88 | 851 |
| 10 | B | <16 | <16 | 24 | 32 | 64 | 851 |
| 50 | Control | <16 | <16 | 40 | 48 | 56 | 790 |
| 50 | A | <16 | <16 | 48 | 56 | 88 | 794 |
| 50 | B | <16 | <16 | 48 | 48 | 72 | 794 |
| 100 | Control | <16 | <16 | 48 | 48 | 64 | 790 |
| 100 | A | 16 | <16 | 56 | 64 | 80 | 794 |
| 100 | B | <16 | <16 | 48 | 56 | 72 | 794 |
| 250 | Control | <16 | <16 | 40 | 56 | 56 | 790 |
| 250 | A | <16 | <16 | 48 | 72 | 80 | 794 |
| 250 | B | <16 | <16 | 48 | 56 | 72 | 794 |
| 500 | Control | <16 | <16 | 48 | 56 | 56 | 790 |
| 500 | A | 16 | <16 | 48 | 72 | 80 | 794 |
| 500 | B | <16 | <16 | 48 | 56 | 72 | 794 |

Both final batches met every [100- and 500-product budget](create-supply-performance.md). At 500 products, append stayed at 48 ms. Middle deletion measured 72 and 56 ms against 56 ms. Invalid finalization consistently cost more, moving from 56 ms to 80 and 72 ms. The corresponding median script time rose from 38 ms to 131 and 106 ms across the wider sampling window, which includes focus and scroll work. The benchmark does not isolate the cost of each change.

These results support keeping virtualization with error recovery. They show a measurable cost for rejected submissions and some variation on edits and deletion. The mounted element count remained flat from 50 through 500 rows. Profile focus and scroll work on slower devices before making stronger performance claims.

## Method and limits

- Store production builds using Next.js 16.5.2 and a local fixture backend. Chromium 147.0.7727.15 ran at 1440 × 900 with one Playwright worker. The [benchmark procedure](create-supply-performance.md) excludes seeding, setup scrolling, opening menus and network saves.
- Each repetition checks edits, append, deletion by client ID and rejected finalization with a missing price on the last row. Both endpoints stay mounted. Recovery runs additionally check viewport visibility and focus. Separate tests exercise an unmounted middle row with both Save draft and Finalize supply.
- Event Timing records the longest matching event through the next paint. A value of `<16` means no matching event reached the reporting threshold. This does not measure time to complete scrolling. Script and style/layout are independent CDP deltas sampled from before the action until 220 ms after it returns.
- Three repetitions per batch and rounded event durations limit precision. These runs cannot establish field INP, low-end scrolling speed or screen-reader speech quality.

## Recovery checks

- The browser workflow builds 33 products plus a placeholder through the UI. It checks keyboard traversal, retained values and blur errors, full-table mode, header focus, summary navigation, focus on an unmounted invalid unit after confirmation, and bulk deletion.
- With 500 missing prices, saving a draft focused the first price. Correcting it left 499 invalid products and retained focus. The summary button then focused the second price.
- Manual screen-reader testing remains outstanding. Check announcement of the error count, the focused field and its description, and navigation in both table modes before rollout.
