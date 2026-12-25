# Supply editor hydration and blur tracking

The control is `61275e8e` on `codex/update-supply-collection`. The updated build defers reading the window offset until the virtualizer attaches, estimates populated rows at 73 px and subscribes each mounted cell to its blur history.

## Restoring a large draft

The [browser tests](../apps/store/e2e/SupplyScrollRestoration.spec.ts) cover a saved 500-row draft. One holds back client scripts, scrolls the server HTML to the middle and checks that the pinned first input survives hydration. The control reported React hydration error #418 and replaced the pinned input. The updated build retained it without a page error. The other test reloads, navigates away and returns through browser Back, then edits row 250.

With a 65 px estimate, measuring 73 px rows above the viewport shifted the page by 48 px on reload and another 40 px on Back. With the updated estimate, a separate diagnostic run measured the same scroll offset (18,411 px) and row 250 input position (402.5 px from the top) at each checkpoint. The automated assertions allow less than 65 px movement and require the intended input in view. Other browsers, variable-height errors and a full-table view can have different geometry.

## Production measurements

Next.js 16.5.2, Chromium 147.0.7727.15, 1440 × 900, one Playwright worker. Each build used the [existing workloads](update-supply-performance.md#method-and-limits) with a fixture backend. UpdateSupply opens a saved draft. CreateSupply seeds entries in the browser. Medians below use three runs per size, in milliseconds. `<16` means no matching Event Timing event reached the reporting threshold. Elements are counted before scrolling. The [360 samples](supply-hydration-performance.csv) include separate script and style/layout times.

Timings exclude navigation, hydration, scroll preparation and network saves. These runs measure interactions and verify invalid field recovery. They do not measure hydration speed or isolate the cost of blur. Small differences are hard to distinguish from normal timing variation with three repetitions.

## Alternating builds at 500 products

The full sweep ran each build separately. Several updated medians were higher. The control also showed a large change between 50 and 100 rows, so a second experiment ran both servers concurrently and exercised one at a time. Each editor ran control then updated, updated then control, and control then updated.

| Editor | Build | Comment | Quantity | Add | Delete middle | Invalid finalize |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| UpdateSupply | Control | 24 | 16 | 88 | 88 | 176 |
| UpdateSupply | Updated | 32 | 16 | 80 | 80 | 152 |
| CreateSupply | Control | <16 | 16 | 80 | 96 | 144 |
| CreateSupply | Updated | <16 | 16 | 88 | 80 | 112 |

Both editors met every [interaction target](create-supply-performance.md) at 100 and 500 rows in the sweep and at 500 rows in the alternating check. The broader slowdown in the sweep did not recur when alternating. UpdateSupply comment typing and CreateSupply append each increased by 8 ms in the alternating comparison. UpdateSupply comment samples were 24, 32 and 24 ms on control and 24, 32 and 32 ms after the change. These results support keeping the fixes while monitoring those interactions.

## Separate sweeps

### UpdateSupply

| Products | Build | Comment | Quantity | Add | Delete middle | Invalid finalize | Elements |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | Control | 16 | 16 | 40 | 48 | 104 | 855 |
| 10 | Updated | 16 | <16 | 48 | 48 | 104 | 855 |
| 50 | Control | 24 | 16 | 72 | 72 | 160 | 798 |
| 50 | Updated | 24 | 16 | 72 | 72 | 144 | 798 |
| 100 | Control | 16 | <16 | 48 | 56 | 96 | 798 |
| 100 | Updated | 24 | 16 | 72 | 72 | 152 | 798 |
| 250 | Control | 16 | <16 | 48 | 56 | 104 | 798 |
| 250 | Updated | 24 | 16 | 80 | 72 | 160 | 798 |
| 500 | Control | 16 | <16 | 48 | 56 | 104 | 798 |
| 500 | Updated | 24 | 16 | 72 | 80 | 160 | 798 |

### CreateSupply

| Products | Build | Comment | Quantity | Add | Delete middle | Invalid finalize | Elements |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | Control | <16 | <16 | 24 | 24 | 64 | 851 |
| 10 | Updated | <16 | 16 | 40 | 40 | 112 | 851 |
| 50 | Control | <16 | <16 | 40 | 48 | 72 | 794 |
| 50 | Updated | <16 | 16 | 80 | 80 | 112 | 794 |
| 100 | Control | <16 | <16 | 48 | 56 | 72 | 794 |
| 100 | Updated | <16 | 16 | 80 | 80 | 136 | 794 |
| 250 | Control | <16 | <16 | 48 | 56 | 64 | 794 |
| 250 | Updated | <16 | 16 | 72 | 72 | 112 | 794 |
| 500 | Control | <16 | <16 | 48 | 56 | 72 | 794 |
| 500 | Updated | <16 | 16 | 72 | 80 | 112 | 794 |
