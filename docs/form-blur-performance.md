# Blur tracking in large forms

## Decision

Keep TanStack Store. In the default virtualized table the median script time
for a first blur changed by less than 1 ms. With all 500 rows mounted it rose
by about 4 ms. We accept that cost in the optional full view to remove the
custom listener map, subscription cleanup and React hook. The form still
owns the rules for forgetting deleted keys and resetting blur history.

## Blurring a field

Values are milliseconds, **custom → TanStack**. Both builds opened an
UpdateSupply draft with 500 saved rows. The default view mounted 24 rows.
**Show all products** mounted 500.

| Mounted rows | Quantity | Blur | Script median | Frame median | Frame p95 |
| ---: | --- | --- | ---: | ---: | ---: |
| 24 | Valid | first | 1.51 → 1.75 | 14.55 → 14.85 | 18.31 → 21.29 |
| 24 | Valid | repeat | 1.41 → 1.44 | 12.65 → 11.90 | 20.66 → 21.30 |
| 24 | Invalid | first | 9.51 → 8.98 | 25.35 → 22.80 | 52.92 → 51.89 |
| 24 | Invalid | repeat | 1.52 → 1.53 | 11.40 → 12.95 | 16.21 → 20.05 |
| 500 | Valid | first | 5.99 → 9.79 | 28.30 → 32.25 | 32.55 → 38.07 |
| 500 | Valid | repeat | 5.82 → 6.10 | 29.50 → 28.40 | 32.42 → 32.84 |
| 500 | Invalid | first | 7.10 → 11.03 | 104.30 → 107.80 | 112.76 → 116.90 |
| 500 | Invalid | repeat | 6.11 → 6.04 | 30.35 → 30.95 | 34.12 → 36.45 |

Each build ran three times in each view. Each run used rows 244–255.
Half the quantities were valid. For the other half, enter zero and verify
the error stays hidden while typing. Press Tab to move from quantity to
unit price, return to quantity and press Tab again. Check focus after each
Tab, check the invalid input's accessible error, then correct the value and
verify the error clears. Each table cell summarizes 18 samples per build.

- **Script** measures the change in Chromium's CDP ScriptDuration across
  Tab and the subsequent frame. It includes focus handlers and validation UI.
- **Frame** approximates elapsed time from Tab keydown to a zero-delay timer
  scheduled inside the next animation frame. It includes scheduling delays.
  This estimates local responsiveness. It cannot measure actual display
  time or field INP. With 18 samples, p95 is sensitive to outliers.

## Editing and validation

The [existing workloads](update-supply-performance.md#method-and-limits)
measure the slowest matching keyboard or pointer event for each interaction.
Values are medians in milliseconds across three runs. `<16` means no matching
event reached Chromium's reporting threshold. Both editors used their default
rendering mode. Both met every [100- and 500-row target](create-supply-performance.md).
At 500 rows all five medians matched for both editors.

### UpdateSupply

| Products | Store | Comment | Quantity | Add | Delete middle | Invalid finalize |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 10 | Custom | <16 | <16 | 24 | 32 | 64 |
| 10 | TanStack | <16 | <16 | 24 | 32 | 64 |
| 50 | Custom | 16 | <16 | 40 | 48 | 96 |
| 50 | TanStack | 16 | <16 | 48 | 48 | 96 |
| 100 | Custom | 16 | <16 | 48 | 48 | 96 |
| 100 | TanStack | 16 | <16 | 48 | 48 | 96 |
| 250 | Custom | 16 | <16 | 48 | 48 | 96 |
| 250 | TanStack | 16 | <16 | 48 | 48 | 96 |
| 500 | Custom | 16 | <16 | 48 | 48 | 104 |
| 500 | TanStack | 16 | <16 | 48 | 48 | 104 |

### CreateSupply

| Products | Store | Comment | Quantity | Add | Delete middle | Invalid finalize |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 10 | Custom | <16 | <16 | 24 | 24 | 64 |
| 10 | TanStack | <16 | <16 | 24 | 24 | 64 |
| 50 | Custom | <16 | <16 | 48 | 48 | 72 |
| 50 | TanStack | <16 | <16 | 40 | 48 | 72 |
| 100 | Custom | <16 | <16 | 48 | 48 | 72 |
| 100 | TanStack | <16 | <16 | 40 | 48 | 72 |
| 250 | Custom | <16 | <16 | 48 | 48 | 64 |
| 250 | TanStack | <16 | <16 | 40 | 48 | 64 |
| 500 | Custom | <16 | <16 | 40 | 48 | 64 |
| 500 | TanStack | <16 | <16 | 40 | 48 | 64 |

## Reproduction and limits

Compare commit `90d9b2d0` (custom listeners) with the TanStack React Store
0.11.4 implementation. Use Next.js 16.5.2 production builds, the local fixture
backend, Chromium 147.0.7727.15 at 1440 × 900 and one Playwright worker.
For each scenario, run custom then TanStack, reverse the order for the second
pair and repeat the first order for the third. Both builds use a fresh page
navigation for each run. Timing excludes setup and navigation.

See [blur samples](form-blur-samples.csv) and [editing samples](form-blur-editing.csv).
The comparisons describe these runs on one machine. They cannot establish
statistical equivalence, predict low-end device performance or quantify the
cost of copying a set after thousands of distinct fields have blurred.
