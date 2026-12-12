# Editable line items

Start in `apps/store/src/features/supplies/shared/SupplyEditorForm`. Compare `SurplusEditorForm` for unit cost and `TransferEditorForm` for a coupled stock selection. See [data tables](../../../../docs/data-tables.md) for shared rendering behavior.

## Preserve row identity

- The form owns the array. Subscribe to its values in the editor and pass them to the entries section. Use a stable `clientId` for table/selection identity. Saved entries can use `existing-<id>`, and the initial empty row uses `initial-placeholder` for the refresh helpers. Use current indexes only for paths such as `supplyEntries[2].quantity`. Keep client IDs out of the wire payload.
- Hoist static columns or memoize `getColumns` with the form and stable callbacks. Render `form.Field` at the cell boundary. Import `useDataTableSelection` from `@ordero/ui` and `useEditableTableRows` from `@/lib/hooks/useEditableTableRows`. Use `DataTableCell` with `width="full"` for controls that fill the column.
- Supply `rowsCount`, `getRows`, `isSubmitting`, `pushRow`, `removeRow`, `createEmptyRow`, `hasOnlyBlankRow` and `clearSelection`. Attach `addRowButtonRef` and use `appendRowAndScroll`. Pass IDs to `deleteRow` or a Set to `deleteRows`. The hook resolves current indexes, removes in reverse, restores a placeholder and clears selection. Guard append during submission. For a non-table collection see `useScrollAfterAppend`.

## Keep validation, serialization and errors aligned

Define one feature-owned blank-row predicate. A genuinely empty placeholder may be ignored. Partial rows, including a comment or explicit zero, need appropriate validation. When a row becomes blank, clear stale sibling errors through targeted revalidation as in `SurplusEditorForm/columns.tsx`. Let the chosen intent determine whether zero complete entries are allowed.

Build the submitted row IDs using the exact filter and order of the payload **before** awaiting the request. Match backend bracket or dotted indexes to those IDs, then to current indexes. Translate wire fields to form paths and ignore removed or unknown IDs. In `TransferEditorForm/utils/mapTransferFieldErrors.ts` both variant and unit ID errors belong to `stockItem`. A blank first row followed by a submitted product must display backend error zero on the second row.

Test inserting and deleting, one remaining placeholder, duplicate exclusions, numeric zero, sibling correction, pending locks, selection mode, error mapping after reindexing and submission without UI-only fields. Check the [action bar](../../feature-page-layout/SKILL.md) remains usable on long forms.
