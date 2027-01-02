# Editable line items

Start in `apps/store/src/features/supplies/shared/SupplyEditorForm`. Compare `SurplusEditorForm` for unit cost and `LossEditorForm` and `TransferEditorForm` for stock-dependent quantity validation. Use `lib/domain/warehouses/stockSelection.ts` to identify stock lines by variant and unit. Build picked keys once per stock selection or structural change and pass the set to the pickers. See [data tables](../../../../docs/data-tables.md) for shared rendering behavior.

## Preserve row identity

- The form owns the array. Subscribe to the smallest slice needed for the table. Keep cell value subscriptions local. Use a stable `clientId` for table/selection identity. Saved entries can use `existing-<id>`, and the initial empty row uses `initial-placeholder` for the refresh helpers. Use current indexes only for paths such as `supplyEntries[2].quantity`. Keep client IDs out of the wire payload.
- Follow [column ownership](../../../../docs/data-tables.md#column-ownership). Select a feature helper’s result in the cell. Share the amount calculation with document totals and keep completeness filtering in the aggregate helper. Test incomplete rows, zero and missing values.
- Hoist static columns or memoize `getColumns` with the form and stable callbacks. For indexed editors, render `form.Field` at the cell boundary. Import `useDataTableSelection` from `@ordero/ui` and `useEditableTableRows` from `@/lib/hooks/useEditableTableRows`. Use `DataTableCell` with `width="full"` for controls that fill the column.
- Supply `rowsCount`, `getRows`, `isSubmitting`, `pushRow`, `removeRow`, `createEmptyRow`, `hasOnlyBlankRow` and `clearSelection`. Attach `addRowButtonRef` and use `appendRowAndScroll`. Pass IDs to `deleteRow` or a Set to `deleteRows`. The hook resolves current indexes, removes in reverse, restores a placeholder and clears selection. Disable pending controls and guard append and delete in the mutation hook using live submission state, before allocating IDs or scheduling scroll. For a non-table collection see `useScrollAfterAppend`.

## Fixed rows

For a fixed list such as Transfer receiving, use `useFixedCollectionTable` with
stable client IDs and the shared cell binding. Keep selection and mutations in
`useEditableCollectionTable` for lists that need them. If the editor uses explicit
buttons without a native form, mark its container with `data-entry-editor` for
error recovery. Validate every required row and apply bulk edits in one array
write. Verify zero, missing values, recovery and the bulk action after a failed
submission.

## Large collection exception

For a measured large-table bottleneck, see [collection ownership](../../../../docs/forms.md#large-editable-collections).
Use `apps/store/src/lib/components/EditableCollection`. Keep column definitions and validators inside each feature. Import the public API from `@/lib/components/EditableCollection`. Bind `createCollectionCells` at module scope. Bind `createEditableCollection` with the top-level array name and typed validator and blank-row predicate. Use `selectErrors` for array validation. For form-level `onDynamic` validation, pair `selectFormErrors` with [`updateFormErrors`](../../../../docs/form-concepts.md#who-owns-incremental-form-errors) so a valid retry can clear incremental errors. Keep value and metadata access in the factory. Assign every key except `clientId` a `validate` or `editOnly` policy. Declare dependent client checks with `revalidateOnChange` and preserve server errors on untouched cells unless `invalidateDependentError` identifies a changed dependency such as a different stock line. Record submitted row IDs before validation when a dependency can expose errors on fresh rows. Use the same visibility store for cells and the summary. Use one registered array field and `removeRows(ids)`.

Keep edits scoped to the changed field and its dependencies even after a failed submit. Trace explicit validation calls after `editEntry` and avoid rerunning a full form validator on each correction. For [cross-row rules](../../../../docs/form-concepts.md#how-do-cross-row-rules-work-during-correction), include peers affected by both the old and new values. Preserve deferred checks and validate all applicable rows on submit.
Bind feature aliases in the collection factory. Keep server path mapping and error aggregation in separate pure utilities. Return structured notices for the summary component to format. Keep DOM focus and row mounting in the recovery hook.
Preserve blur and error state across unmounts, prune deleted IDs, and keep server messages separate from client errors. Clear blur history when resetting to an accepted revision, including when IDs are reused. Replay merged edits after the reset so they remain dirty.
Decide [whether to virtualize](../../../../docs/form-performance.md#when-to-virtualize) separately from field ownership. Keep full rendering unless measured DOM costs justify virtualization. If complete DOM access is required, retain full rendering or provide an accessible full view.
Use `useEditableCollectionTable` with optional virtualization. Use `appendRowAndScroll`, `deleteRow(id)` and `deleteSelectedRows()` for table actions. Pass the table hook’s `errorRecovery` props to `CollectionErrorSummary` in the action bar so selection cannot replay a previous focus request. For virtualized editors, [keep the complete table model](../../../../docs/data-tables.md#row-virtualization), preserve keyboard traversal and reveal invalid offscreen controls on failed submission. Verify both sides of the cutoff and document any Find or screen reader limitations.

## Keep validation, serialization and errors aligned

Define one feature-owned blank-row predicate. A genuinely empty placeholder may be ignored. Partial rows, including a comment or explicit zero, need appropriate validation. When a row becomes blank, clear stale sibling errors for that client ID. Let the chosen intent determine whether zero complete entries are allowed.

Build the submitted row IDs using the exact filter and order of the payload **before** awaiting the request. Match backend bracket or dotted indexes to those IDs. Keep errors keyed by ID for collection fields. Resolve current indexes for indexed fields. Translate wire fields to form paths and ignore removed or unknown IDs. In `TransferEditorForm/utils/entryCollection.ts` variant ID errors belong to `stockItem`. A blank first row followed by a submitted product must display backend error zero on the second row.

For RFC 9457 backend errors in `EditableCollection` forms, use `mapCollectionApiError` from `@/lib/components/EditableCollection` (rather than passing raw wire array paths directly to `splitMountedFormErrors`). It bridges `mapApiFormError` → `mapCollectionFieldErrors` → `splitMountedFormErrors` for header fields, falls back to a toast when submitted rows were removed or no fields bound, and supports inline duplicate-row highlighting via `duplicateEntry`. When using `duplicateEntry`, call `clearResolvedDuplicateCellErrors` on duplicate-key edits and row deletions so surviving sibling rows do not retain stale duplicate errors.

Test inserting and deleting, one remaining placeholder, duplicate exclusions, numeric zero, sibling correction, pending locks, selection mode, error mapping after reindexing and submission without UI-only fields. Check the [action bar](../../feature-page-layout/SKILL.md) remains usable on long forms.
