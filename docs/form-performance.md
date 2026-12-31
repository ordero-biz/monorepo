# Form performance

For implementation conventions, start with [Form Architecture](forms.md).

## When to measure

For a new form, identify the typical and largest supported workload. Check typing, blur, correction and invalid submission at both sizes. For an ordinary short form, start with a manual check and narrow subscriptions. Profile noticeable delays. For a high-volume editor, record a production baseline before choosing a more complex implementation.

For an existing form, compare the affected actions when changing subscriptions, validation frequency, row rendering, selection, mutations or draft hydration. Exercise both create and edit when they share the changed path. Copy and styling changes with no impact on interaction or layout need no benchmark.

## Interaction budgets

Use these lab targets for supply editors and as starting points for comparable editable tables. Each limit applies to the median in milliseconds for one action at one size. For smaller bounded forms, use real workloads and the applicable typing and submission targets. Document any different target and why it fits the workflow.

| Populated rows | Type text | Replace number | Append | Delete middle | Invalid submit |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | <100 | <100 | <200 | <200 | <500 |
| 500 | <100 | <100 | <250 | <250 | <1,000 |

For large editable collections, report separate medians for initial typing,
invalid submission, the keystroke that corrects an error, and the next keystroke
in the same field. Use the same <100 ms editing target for both post-submit
keystrokes. Check first and repeat blur separately when changing field metadata
or error handling. If rows interact, include a correction that changes another
row's validity. Verify affected errors update and unrelated errors remain.
Compare against the base at 100 and 500 rows where supported.

For draft or virtualization changes, also record time until the restored row is usable and mounted row count at a fixed viewport. Compare with the base revision. Mounted rows should stay roughly constant as the dataset grows beyond the viewport and overscan.

## When to virtualize

1. Start with ordinary fields and fully rendered rows. Keep this for short, bounded or paginated lists that meet the targets. Prefer full rendering when browser Find or continuous assistive technology navigation across all rows is required and no equivalent accessible path exists.
2. Profile the slow action. If an edit wakes unrelated rows, narrow the subscriptions. If registration, reindexing or field metadata dominates, consider [one collection field](forms.md#large-editable-collections). If validation scans the entire array per keystroke, narrow change validation and retain full submit checks.
3. Virtualize only when mounting controls, layout or scrolling remains costly at realistic sizes and a production comparison shows improvement. Virtualization reduces mounted DOM work. It cannot fix expensive processing of the full dataset.
4. Choose a cutoff from measurements around the slowdown, independently of the benchmark sizes. Verify focus and pending edits when crossing it in both directions. See the [table contract](data-tables.md#row-virtualization) and [Supply and Surplus examples](data-tables.md#current-usage).

## Reproduce a comparison

- Use production builds of the target branch and candidate. Record revisions, browser, viewport, hardware and fixture. Use one worker, alternate build order and complete at least three valid runs per build and size. For a new workflow record the first baseline.
- Seed realistic rows with valid headers. For Supply and Surplus, seed the create form with populated products and load the edit form from a versioned draft with distinct saved IDs. Type four characters in a middle comment, replace quantity with 7, append a blank row and delete a middle product. Verify edits, row count and deleted identity.
- Restore the fixture with only the last price missing. Time confirmation of finalization. Verify no write, a visible error and focus on the rejected control even when initially unmounted. Also check keyboard traversal, selection across rows, server errors after deletion and access to the last row with the action bar expanded. For drafts, verify scroll restoration, accepted refresh and conflict replay.
- For each action take the longest matching keyboard or pointer event duration through the next paint using Chromium Event Timing. Exclude setup, preparation scrolling, opening menus and network waits. Report a verified interaction below the reporting threshold as `<16 ms` when using a 16 ms threshold. Discard failed instrumentation and disclose exclusions. These timings measure individual lab interactions separately from field INP.
- Compare each median with its budget and base. Repeat noisy differences in alternating pairs before drawing conclusions. Investigate missed targets and repeatable slowdowns even inside budget. A faster action with broken behavior fails the check.

## Review evidence

In the PR, summarize workload, conditions, runs, before/after medians, exceptions and behavior checks. Keep raw samples and traces in temporary storage or CI artifacts. Link them when useful. The [archived supply comparison](https://github.com/ordero-biz/monorepo/blob/6e048a794964559e2f4b98cd6df317184a8ac357/docs/supply-pr195-performance.md) shows the original measurements.

During review, inspect only affected actions and the supplied evidence. Flag missing measurements as an evidence gap when the change poses a concrete performance risk. Request a targeted rerun if necessary.
