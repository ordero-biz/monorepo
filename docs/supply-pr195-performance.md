# Supply editor production benchmarks for PR #195

Compared `develop` at `afc6fb39` with PR #195 at `e5f0f2e0` after the
`useSelector` migration. Both editors met all 20 [interaction targets](create-supply-performance.md)
at 100 and 500 rows. The PR was faster in 47 of 50 comparisons, tied at
the recorded precision in two and slightly slower in one. No material
slowdown was apparent in the measured actions.

## Median latency in milliseconds

Each cell shows the median of three completed runs. `<16` means no matching
event reached Chromium's 16 ms reporting threshold. It does not mean zero.
See the [individual samples](supply-pr195-performance.csv).

### CreateSupply

| Products | Build | Comment | Quantity | Add | Delete middle | Invalid finalize |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 10 | develop | <16 | 16 | 80 | 112 | 112 |
| 10 | PR195 | <16 | 16 | 40 | 48 | 96 |
| 50 | develop | 24 | 24 | 216 | 648 | 464 |
| 50 | PR195 | 16 | 16 | 64 | 72 | 104 |
| 100 | develop | 32 | 40 | 432 | 2,152 | 1,040 |
| 100 | PR195 | 16 | 16 | 64 | 72 | 104 |
| 250 | develop | 56 | 56 | 952 | 12,080 | 4,120 |
| 250 | PR195 | 16 | 16 | 64 | 80 | 96 |
| 500 | develop | 104 | 104 | 2,048 | 77,496 | 14,040 |
| 500 | PR195 | <16 | 16 | 64 | 80 | 104 |

### UpdateSupply

| Products | Build | Comment | Quantity | Add | Delete middle | Invalid finalize |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 10 | develop | 112 | 104 | 136 | 232 | 216 |
| 10 | PR195 | 32 | 16 | 72 | 88 | 224 |
| 50 | develop | 480 | 320 | 400 | 1,752 | 856 |
| 50 | PR195 | 64 | 24 | 168 | 160 | 240 |
| 100 | develop | 656 | 544 | 640 | 3,928 | 1,328 |
| 100 | PR195 | 40 | 24 | 120 | 128 | 256 |
| 250 | develop | 1,360 | 1,240 | 1,776 | 35,352 | 5,088 |
| 250 | PR195 | 48 | 24 | 120 | 144 | 304 |
| 500 | develop | 1,920 | 2,280 | 2,912 | 132,856 | 15,552 |
| 500 | PR195 | 48 | 24 | 136 | 136 | 312 |

## Checking the small-draft result

At 10 rows, UpdateSupply invalid finalization measured 216 ms on develop
and 224 ms on the PR. Samples in run order were 168, 216, 232 ms and
232, 176, 224 ms respectively. We repeated the entire workflow for six
more pairs, starting with the PR and alternating order. Median validation
was 100 ms on develop (96–104 ms) and 104 ms on the PR (96–112 ms).
The small difference remained, with overlapping samples. The second batch
ran faster on both builds. Compare within each batch and avoid inferring
a precise effect from these small samples.

For context, the [previous 500-row results](entry-errors-performance.md)
for add, delete and invalid finalization were 136, 128 and 224 ms for
CreateSupply and 136, 144 and 296 ms for UpdateSupply. This run measured
64, 80 and 104 ms for CreateSupply and 136, 136 and 312 ms for UpdateSupply.
Those historical runs were separate. This comparison against develop
cannot isolate the effect of changing the subscription hook.

## Method and exclusions

- Built both revisions in isolated checkouts with Next.js 16.5.2 in
  production mode. Used the same local fixture backend, Chromium
  147.0.7727.15 at 1440 × 900 and one Playwright worker. Each run used
  a fresh browser context. The main schedule started with develop,
  reversed the order for pair two and started with develop for pair three.
- Used the [creation workload](create-supply-performance.md#reproduce-the-workload)
  and [saved draft workload](update-supply-performance.md#method-and-limits).
  Typed four comment characters, replaced the quantity with 7, appended
  a blank row, then deleted a middle product. Checked the edits, appended
  control, resulting row count and deleted identity. Reloaded or reseeded
  the original rows with the last price missing or cleared, then confirmed
  finalization. Verified the invalid price, absence of a save request and,
  on the PR, focus and visibility of the rejected field.
- Each action records the longest matching keyboard or pointer event via
  Chromium Event Timing. The CSV includes separate script and layout/style
  deltas from Chromium and the initial DOM element count. Navigation,
  setup, menu opening and preparation scrolling were outside the timings.
  This is a lab comparison of five actions, not field INP or scroll throughput.
- Two initial 500-row develop UpdateSupply attempts stopped after deletion.
  A captured form reference disagreed with the rendered table. The retry
  confirmed a stale reference by inspecting the mounted form and the full
  product order. Both partial attempts are marked `excluded` in the CSV.
  The remaining develop runs checked the complete rendered product sequence
  after deletion. Validation used the visible price error and absence of a
  write even when the captured form was stale. All 60 main workflows
  completed successfully, plus 12 separate follow-up workflows.
