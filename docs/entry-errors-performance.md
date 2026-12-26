# Collection error representation in production

Compare the `EntryErrors` Map subclass at `7093abcc` with a plain object
containing [cells, rows and collection](form-concepts.md#how-can-one-field-hold-many-errors).
Both builds use the same TanStack blur store and virtualized table.

Both editors met all [100- and 500-row targets](create-supply-performance.md).
At 500 rows, invalid finalization went from 312 to 296 ms on UpdateSupply
and from 200 to 224 ms on CreateSupply. The latter had overlapping samples
(264, 184, 200 ms versus 224, 232, 200 ms). No consistent slowdown appeared
across the two editors. The sample sizes cannot rule out smaller changes.

## Editing and validation

The tables show the median of three runs in milliseconds. Each build used the
[existing workflows](update-supply-performance.md#method-and-limits) for a
saved draft and a newly populated form. The last row has one invalid price at
finalization. The benchmark checks the edited values, appended row, identity
of the deleted row, validation error, focus and viewport visibility.

Use the longest matching keyboard or pointer event for each action.
`<16` means no matching event reached Chromium's 16 ms Event Timing threshold.
See the [editing and correction samples](entry-errors-editing.csv).

### UpdateSupply

| Products | Errors | Comment | Quantity | Add | Delete middle | Invalid finalize |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 10 | Class | 24 | 16 | 80 | 80 | 216 |
| 10 | Object | 32 | 16 | 80 | 88 | 184 |
| 50 | Class | 32 | 16 | 136 | 136 | 288 |
| 50 | Object | 40 | 16 | 136 | 128 | 216 |
| 100 | Class | 40 | 24 | 128 | 144 | 288 |
| 100 | Object | 48 | 24 | 136 | 144 | 288 |
| 250 | Class | 40 | 24 | 128 | 136 | 272 |
| 250 | Object | 32 | 16 | 72 | 128 | 280 |
| 500 | Class | 48 | 16 | 136 | 144 | 312 |
| 500 | Object | 48 | 24 | 136 | 144 | 296 |

### CreateSupply

| Products | Errors | Comment | Quantity | Add | Delete middle | Invalid finalize |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 10 | Class | <16 | 16 | 72 | 80 | 184 |
| 10 | Object | <16 | 16 | 72 | 80 | 184 |
| 50 | Class | 16 | 24 | 128 | 112 | 216 |
| 50 | Object | 16 | 24 | 136 | 128 | 200 |
| 100 | Class | 16 | 24 | 128 | 136 | 224 |
| 100 | Object | 16 | 24 | 136 | 128 | 208 |
| 250 | Class | 16 | 24 | 128 | 152 | 232 |
| 250 | Object | 16 | 24 | 144 | 128 | 224 |
| 500 | Class | 16 | 24 | 136 | 144 | 200 |
| 500 | Object | 16 | 24 | 136 | 128 | 224 |

### Correcting one of 500 invalid prices

In a separate CreateSupply run, leave every unit price blank and confirm
finalization. Check focus on the first price and a count of 500 invalid rows.
Press 5, verify the first error clears and 499 remain, then follow the
summary to row 2. The last price must still be invalid.

| Interaction | Class median (ms) | Object median (ms) |
| --- | ---: | ---: |
| Finalize with 500 errors | 248 | 240 |
| Correct one price | 48 | 32 |

All six attempts preserved the other errors and moved focus as expected.

## Blur and error visibility

All times are milliseconds, **class → object**. The [blur workload](form-blur-performance.md#blurring-a-field)
uses Tab to move from quantity to unit price and checks focus, error visibility
and correction. The same 500-row saved draft runs with 24 rows mounted and
with all rows mounted. Each condition has 18 observations per build.

| Mounted rows | Quantity | Blur | Script median | Frame median | Frame p95 |
| ---: | --- | --- | ---: | ---: | ---: |
| 24 | Valid | first | 3.11 → 2.92 | 19.30 → 14.20 | 25.26 → 23.17 |
| 24 | Valid | repeat | 2.60 → 2.71 | 14.65 → 17.20 | 25.23 → 27.98 |
| 24 | Invalid | first | 21.91 → 22.96 | 41.30 → 41.10 | 93.42 → 115.74 |
| 24 | Invalid | repeat | 2.75 → 2.68 | 14.30 → 15.85 | 23.60 → 25.21 |
| 500 | Valid | first | 15.82 → 14.04 | 56.25 → 57.20 | 68.67 → 65.52 |
| 500 | Valid | repeat | 9.56 → 9.29 | 52.25 → 51.90 | 58.72 → 60.63 |
| 500 | Invalid | first | 17.00 → 17.11 | 219.65 → 223.40 | 318.34 → 247.85 |
| 500 | Invalid | repeat | 9.73 → 9.40 | 51.30 → 50.35 | 57.48 → 57.69 |

Script measures Chromium script time across the interaction. Frame measures
keydown to a timer after the next animation frame callback. This is an
approximation affected by scheduling, layout and focus changes. It cannot
isolate time spent in error handling or measure production INP.

### Follow-up on the slowest virtualized blurs

Row 250 was the slowest invalid first blur in each initial run. It also
looked slower with the object, so we repeated the same Tab sequence for
six more pairs. The difference reversed in the follow-up. Both builds
showed a spike at this position. We did not isolate the cause. The row
250 medians use three observations per build initially and six per build
in the follow-up. Treat the percentiles as descriptive only.

| Invalid first blur | Script median | Frame median | Frame p95 |
| --- | ---: | ---: | ---: |
| Initial · All tested rows | 21.91 → 22.96 | 41.30 → 41.10 | 93.42 → 115.74 |
| Initial · Row 250 | 72.06 → 90.35 | 90.60 → 113.00 | 107.52 → 129.47 |
| Follow-up · All tested rows | 25.22 → 23.31 | 47.70 → 43.05 | 133.55 → 118.17 |
| Follow-up · Row 250 | 100.28 → 87.62 | 127.50 → 111.15 | 148.40 → 132.87 |

See the [initial and follow-up blur samples](entry-errors-blur.csv).

## Method and limits

Use two Next.js 16.5.2 production builds with the same local fixture backend,
Chromium 147.0.7727.15, 1440 × 900 and one Playwright worker. For each
scenario run class then object, reverse the order and repeat the first order.
The six follow-up pairs alternate order starting with the object. Exclude
navigation, setup and network saves. Compare builds within this session.
Three editing samples per case and one machine limit precision.
