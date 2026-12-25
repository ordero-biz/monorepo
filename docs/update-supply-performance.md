# UpdateSupply production comparison

The indexed control is `7d22327d` from the CreateSupply branch. The candidate uses the same single field and virtual table as CreateSupply. Both ran on the editable saved draft page with the same fixture backend and the same production build settings.

## Interaction timings

Medians in milliseconds over three repetitions. Elements are counted after the saved draft loads, before scrolling. See [the recorded samples](update-supply-performance.csv).

| Products | Registration | Comment | Quantity | Add | Delete middle | Invalid finalize | Elements |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | indexed | 40 | 32 | 48 | 72 | 72 | 853 |
| 10 | collection | <16 | <16 | 24 | 32 | 64 | 855 |
| 50 | indexed | 176 | 144 | 152 | 856 | 464 | 3,253 |
| 50 | collection | 16 | <16 | 48 | 48 | 104 | 798 |
| 100 | indexed | 424 | 336 | 416 | 2,864 | 1,000 | 6,253 |
| 100 | collection | 16 | <16 | 48 | 56 | 96 | 798 |
| 250 | indexed | 944 | 928 | 1,000 | 37,296 | 3,736 | 15,253 |
| 250 | collection | 16 | <16 | 48 | 56 | 104 | 798 |
| 500 | indexed | 1,352 | 1,536 | 1,800 | 88,368 | 10,000 | 30,253 |
| 500 | collection | 16 | <16 | 48 | 56 | 104 | 798 |

The collection build met all five [interaction budgets](create-supply-performance.md) at 100 and 500 products. At 500, median deletion fell from 88,368 to 56 ms, append from 1,800 to 48 ms, and invalid finalization from 10,000 to 104 ms. The window kept the document at 798 elements from 50 through 500 products.

Indexed deletion at 500 products took 139,592, 86,936 and 88,368 ms across the three runs. The improvement holds even against the fastest of those samples. The measurements compare the complete editor implementations, including virtualization. They cannot isolate how much each individual change contributed.

## Method and limits

- Next.js 16.5.2 production build, Chromium 147.0.7727.15 at 1440 × 900, one Playwright worker per benchmark. The fixture loaded a versioned draft with distinct saved entry IDs and valid quantities and prices. Unlike the [CreateSupply workload](create-supply-performance.md), this starts with saved entries and includes UpdateSupply's dirty-state subscription.
- Scroll to the middle, type a four-character comment, replace the quantity, append a blank product, return to the middle and delete the edited row. Check both values, the appended control, final length and the ID removed. Reload the saved version, clear the last price and confirm finalization. Check that the price is rejected. The collection build also checks focus and viewport visibility.
- The CSV records the longest matching Event Timing duration for each interaction. `<16` means no matching event reached the 16 ms reporting threshold. Script and layout times are separate CDP deltas. Navigation, hydration, preparation scrolls, menu opening, clearing the price and network saves are excluded.
- During the first 500-product indexed validation, the page displayed the required-price error but a captured form reference reported zero attempts. That sample is marked excluded. Repeating that validation and the remaining 500-product runs used the visible invalid control and absence of a PATCH request as checks. Some indexed timings overlapped separate workflow checks. Timing variation and three samples per case limit precision.
- These measurements cover the default editor. Full-table mode, the conflict preview, screen-reader speech and low-end scrolling speed were not benchmarked.

## CreateSupply regression check

The same final build also ran the [creation workload](create-supply-performance.md) with three repetitions per size. The fixture seeds the new form directly. These medians check the shared implementation against the creation budgets.

| Products | Comment | Quantity | Add | Delete middle | Invalid finalize | Elements |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | <16 | <16 | 24 | 32 | 64 | 851 |
| 50 | <16 | <16 | 48 | 48 | 72 | 794 |
| 100 | <16 | <16 | 40 | 56 | 64 | 794 |
| 250 | <16 | <16 | 48 | 56 | 64 | 794 |
| 500 | <16 | <16 | 48 | 56 | 72 | 794 |

## Draft lifecycle

The [shared editor](forms.md#large-editable-collections) keeps editable values in one ordered array. Saving or accepting a refresh clears blur history and resets to the accepted baseline before replaying local differences. Failed writes leave that baseline unchanged. The [browser scenarios](../apps/store/e2e/SupplyRefresh.spec.ts) cover both conflict choices, repeated remote revisions, retained local additions, external finalization, offscreen validation, retry and the version used for saving.
