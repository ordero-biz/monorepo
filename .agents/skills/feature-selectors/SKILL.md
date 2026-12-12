---
name: feature-selectors
description: Build selects, comboboxes and dependent record pickers across apps, including async pagination, option identity, existing selections, disabled choices and draft review before selection.
---

# Feature selectors

Use `Select` from `@ordero/ui` for a small fixed set and `Combobox` for search or multiple values. Keep requests and selection policy in the owning app. See [form selections](../../../docs/forms.md#selection-records-and-submission).

For paged data reuse the target app's async wrapper if available. Store's `apps/store/src/lib/components/AsyncCombobox` and `features/categories/shared/CategoriesAsyncCombobox` illustrate how to separate paging from resource-specific options. In another app use its own query helpers and compose the shared control without importing Store internals.

## Data and interaction

For a new native picker or custom combobox interaction, consult [Modern Web Guidance](../modern-web-guidance/SKILL.md).

For slow search or large option lists, separate request latency from input and rendering delays with [web performance](../web-performance/SKILL.md).

1. Follow [platform-http-requests](../platform-http-requests/SKILL.md) before backend work. Keep the resource request, filters, sort, option shape, disabled rules and copy in the wrapper. Match the target's pagination contract. Store supplies `loadOptions({ page, pageSize })` returning `{ options, nextPage }` and throws `result.error` on failure. Its first page is 1 and `nextPage` is undefined when `page >= totalPages`.
2. `AsyncCombobox` owns open-gated `useInfiniteQuery`, appends page size to the supplied key, deduplicates by value and loads more near the scroll boundary. Choose an options key under the resource's invalidation prefix with an extra discriminator for incompatible shapes. Include varying parent ID, sort, filter and remote search terms. Avoid sharing an infinite key with a paginated list or detail. Local filtering only covers loaded data.
3. Use serializable `TOption | null` or `TOption[]` with `multiple`. Supply a unique string `getOptionValue` and plain text `getOptionLabel`. Use `renderOption` for chips or richer content. Carry enough data in defaults to display off-page selections. Loaded metadata may improve a label without firing a change or causing a PATCH. Model missing metadata explicitly.
4. Use `staticOptions` for fixed choices, mapping “No parent” back to null. Keep sentinels and display labels out of DTOs. Forward the retained props including ref, name, blur, accessible names/descriptions, value, errors, size, variant and change details.
5. For a dependent picker, disable until the owner is known, key results by owner, reconcile invalid choices and revalidate dependent fields. Disable duplicates without disabling the current row's own selection. Confirm destructive changes when they discard work. In transfers the stock identity is variant plus unit within a warehouse.

## Review before changing a value

Use only where the [resource lifecycle](../entity-lifecycle-workflows/SKILL.md) requires it. For examples of Draft and Active rules in Store, compare `features/products/shared/ProductCategoryCombobox` and `features/transfers/shared/TransferEditorForm/selectors/TransferWarehouseCombobox.tsx`.

- Keep the candidate separate from the committed value. Cancel the tentative change via event details where available, close the popup and open a controlled review keyed by identity. Preserve the old selection on cancel and avoid premature blur errors. Restore focus.
- Fetch current details on review, including when there is cached data. Disable confirmation during refresh, after load failure, when ineligible and while mutating. Provide retry. If already Active, select the current record without a write. Otherwise explain permanent effects and confirm activation before committing.
- Check the returned status before selecting, update affected caches and preserve the dialog for retry on failure. An outer Cancel can discard local choices but cannot undo a completed activation.

Test first open, next page and last page, empty/error, duplicate IDs, owner change, selected record outside loaded options, keyboard/blur, pending state, cancel and stale status. Verify actual selected IDs and request counts.
