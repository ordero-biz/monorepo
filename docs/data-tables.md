# Data Tables

## Purpose

`DataTable` in `@ordero/ui` is the shared presentation and interaction layer
for tabular app data. Features own their row shape, column definitions,
queries, mutations, and bulk-action workflows. The component owns table
rendering, client-side sorting and pagination when enabled, and the standard
current-page selection interaction.

Read this guide before changing `packages/ui/src/components/DataTable` or
adding a selectable table to an app feature.

## Architecture and evolution

| Pattern | Status | Ownership | Select-all scope |
| --- | --- | --- | --- |
| Consumer-defined columns with `selectable` and custom checkbox cells | Initial API; retained for compatibility | The feature owns the complete selection column | The feature must match the standard current-page behavior |
| `DataTableSelectionCell` and `DataTableSelectionColumnHeader` | Previous reusable composition API; advanced use only | The feature owns the custom layout; the helpers own checkbox wiring | Current page |
| `selection` prop and `useDataTableSelection` | Current standard | `DataTable` adds the selection column; the feature owns selection state and bulk actions | Current page |

New feature work must use the current standard unless the selection checkbox
must share a cell with feature-specific content or needs a custom column
header. The composition helpers are not a second default API. They are kept
for that advanced layout case and follow exactly the same selection scope.

## Table responsibilities

`DataTable` accepts stable `columns` and `data` references and supports:

- accessible table labelling through the required `ariaLabel`
- custom cells, widths, alignment, wrapping, empty states, and row ids
- controlled or uncontrolled sorting; use `manualSorting` for server sorting
- client or server pagination; use `manualPagination` when `data` already
  contains only the server-provided page
- controlled or uncontrolled row selection
- a built-in selection column through `selection`
- standalone title, count, or controls above the column headers through `header`
- standalone footer content through `footer` and column-aligned summaries
  through `footerColumns`

Feature code owns fetching, filters, request parameters, mutation effects,
dialogs, toasts, and bulk-action bars. Do not put an app resource's query or
mutation logic into `DataTable`.

Use `getRowTone` to return `warning` for rows that need visual emphasis, or
`default` for normal rows. The warning tint remains visible on hover and
selection. Compute domain comparisons in the feature and pass a cheap flag
lookup here. Include a visible explanation such as “Different” in a cell;
row color alone must not convey the meaning.

## Column ownership

Keep column definitions in the feature. Columns choose headers, layout, controls,
formatting and accessible labels. They may select live values, call a feature
helper and delegate user actions to the owning hook. Keep business rules out of
column definitions, including cell renderers, accessors and footers.

Put calculations, rounding, eligibility and validation in pure feature helpers.
Reuse the same calculation wherever the value appears. Test it independently
of React. Keep the decision about which rows contribute to a total separate
from calculating one row's amount.

For example, [Supply columns](../apps/store/src/features/supplies/shared/SupplyEditorForm/columns.tsx)
subscribe to the result of `getSupplyEntryAmount`. The [Supply utilities](../apps/store/src/features/supplies/shared/SupplyEditorForm/utils/entries.ts)
use that helper again after filtering for complete entries. An unfinished row
can preview an amount without contributing to the document total. Surplus
owns its corresponding cost calculation in [its own utilities](../apps/store/src/features/surpluses/shared/SurplusEditorForm/utils/entries.ts).

## Editable cells

Use `<DataTableCell width="full">` around form controls so they fill the
column's available width inside the standard cell padding. The default cell
width fits its content. Define column sizing through `meta.width` or
`meta.minWidth`, rather than a wrapper around the control.

For form-backed editable tables in `apps/store` that add/delete rows and clear
selection, use `useEditableTableRows` (see [Form Architecture](forms.md#editable-table-rows--scroll-on-append))
so row handlers stay referentially stable for `columns` memoization.

<a id="windowed-rows"></a>

## Row virtualization

Start with all rows mounted. Follow [when to virtualize](form-performance.md#when-to-virtualize)
if rendering or scrolling becomes slow. Keep browser Find and assistive
technology requirements in the decision. Unmounted rows are absent from the DOM.

The caller decides which rows to mount. `DataTable` renders them as native
table rows. Keep all records in `data` so select-all still includes unmounted
rows. Passing only the visible records would shrink the table model and
change which records the header checkbox selects.

### What does the caller supply?

| Prop | Purpose |
| --- | --- |
| `bodyRef` | Pass this ref directly to `DataTable` to access the `<tbody>` for measurement and focus recovery with or without virtualization. |
| `rowVirtualization.rows` | List the rows to mount in table order. Each item has a zero-based `index` and the height in pixels of skipped rows before it (`spacerHeightBefore`). |
| `rowVirtualization.measureRow` | Attach a measurement ref to each mounted data row. Its `data-index` identifies the row in the full model. |
| `rowVirtualization.resizeRow` | Optional callback for [expandable details](#expandable-row-details). Receives the parent index and measured height of its whole group in pixels. |

Use a flat record model, including for expandable tables. Supply unique, increasing indexes
into `table.getRowModel().rows` after sorting and pagination. Include both
endpoints, the viewport and the rows needed for keyboard navigation.

### How does the table represent skipped rows?

Imagine three records A, B and C. The caller requests indexes 0 and 2
and sets `spacerHeightBefore` on C to 60. The table renders A, a 60 px inert spacer
spanning the visible columns, then C. The spacer preserves the scroll
distance without mounting B's controls. Select-all still includes B.

With one header row and no column footer, the table reports
`aria-rowcount="4"`. C has `data-index="2"` and `aria-rowindex="4"`.
The ARIA position starts at one and includes the header. A column footer
also counts as a row when present. These attributes describe logical
positions to assistive technology. They cannot expose unmounted controls.

Without `rowVirtualization`, the table renders the full current row model.
The table also falls back to full rendering when details lack `resizeRow`,
when `keepMounted` is requested, when the virtual range is empty or when
an index is out of bounds. This can
happen just after deletion, before the caller recalculates the rows to render.

### Current usage

The create and edit forms for Supply, Surplus, Loss and Transfer use document
scrolling and measured heights above 30 rows, including blank placeholders. Test adding
the 31st row and removing it again. Receive Transfer and Receive Return use
the same cutoff for fixed lists. Verify that a count survives unmounting and
that submission reveals the first invalid row. Keep the server and initial client range
identical, then read the restored scroll position when the hook attaches.
[Create Product](product/product-generation.md#large-collections-and-accessibility) uses
the same cutoff for fixed rows with expandable details.

For the [receiving discrepancy dialog](warehouse/transfer-creation.md),
each table uses the same cutoff independently. Pass the same viewport ref
from `Dialog.Content` to both `useContainedRowVirtualization` calls. They share
range selection, focus retention and measurements with the document hook.
Each table measures its own body offset relative to the viewport, including
the height of any previous table and error summary. The dialog uses a 77 px
initial row estimate. On invalid submission the virtualizer keeps the target
centered while taller neighbors mount. Check a mixed dialog by scrolling into
shortages, submitting with a missing surplus price, and confirming the corrected
value survives scrolling back.

Browser Find and assistive technology can only access mounted rows.
See [how the hook selects rows to mount](form-concepts.md#virtualizing-table-rows).
Verify Tab traversal, focus restoration, error recovery on unmounted rows, resizing,
selection, append and bulk removal when changing virtualization behavior.

## Header content

Use `header` for a title, count, or feature-owned controls above the column
headers. The component provides padding and a wrapping flex
layout with space between its children. Group related content in an inner
element; when stacking a title row and a full-width search bar inside `header`,
give the wrapper `w-full` so it fills the flex row instead of shrinking to its
content. For resource lists with switchable datasets, pair the `<h2>` heading
and a soft count `Chip` on the left with the mode toggle on the right (see
`ProductsList` and `WarehouseDetailListHeader`). The header stays outside
horizontal scrolling and remains visible when the table is empty. Omit it on
tables that do not need a header.

```tsx
<DataTable
  ariaLabel="Warehouse products"
  columns={columns}
  data={stock.content}
  header={<h2>Products</h2>}
/>
```

Features own any controls and their behavior. Adding search here requires
filtering the full dataset or querying the server, not just filtering the
current page. Continue supplying `ariaLabel` to name the table independently
of the visual header.

## Footers and summaries

For currency summaries, obtain `formatCurrency` from `useLocalization()` in the
owning Client Component and keep the currency explicit.

Use `footer` for a standalone `ReactNode` below the table. The component owns
the divider, padding, gap, and minimum height, sharing the bottom-row spacing
with `TablePagination`. Content is aligned to the end by default and stays
outside the table's horizontal scroll area. Supply an inner layout element
when the content needs a different arrangement.

```tsx
<DataTable
  ariaLabel="Supply entries"
  columns={columns}
  data={supply.supplyEntries}
  getRowId={getRowId}
  footer={
    <Typography variant="subtitle1">
      Total {formatCurrency(supply.totalPrice, { currency: 'USD' })}
    </Typography>
  }
/>
```

Use `footerColumns` for one summary row aligned with the table columns. Its
keys are resolved leaf column IDs: use the explicit `id` when present, or
the ID derived from an `accessorKey`. Prefer explicit IDs for accessor
functions or nested accessors so the footer mapping remains clear.

```tsx
<DataTable
  ariaLabel="Supply entries"
  columns={columns}
  data={supply.supplyEntries}
  getRowId={getRowId}
  footerColumns={{
    product: <Typography variant="subtitle1">Total</Typography>,
    total: (
      <Typography variant="subtitle1">
        {formatCurrency(supply.totalPrice, { currency: 'USD' })}
      </Typography>
    ),
  }}
/>
```

`DataTable` renders this summary in a native `tfoot` using the visible leaf
column order, including when headers are grouped. Unspecified columns,
including the built-in selection column, have empty cells. Unknown IDs are
ignored. Each cell follows its column's width, alignment, and wrapping and
includes the standard `DataTableCell` padding; pass content directly without
another `DataTableCell` wrapper. The summary scrolls horizontally with the
table and does not participate in sorting, selection, or pagination.

Both props can be used independently or together. The display order is:
data rows, column summary, standalone footer, pagination. Footers can also
appear with the empty state. Numeric zero is valid content. A column summary
is omitted when none of its visible columns has content; null, undefined,
booleans, and empty strings do not create a summary on their own.

Features own totals and their scope (current page, selected records, or all
matching records). Pass server-provided aggregates when available rather
than assuming the loaded rows represent the full dataset. Footer values can
change without rebuilding the stable `columns` array. Use `footerColumns`
for column summaries; `DataTable` does not render TanStack's
`columns[].footer` definitions.

## Current selection standard

Use `useDataTableSelection` when a feature needs selected records for bulk
actions. It returns the `selection` object for the table, the rows represented
by the current `data`, and `clearSelection` for a completed action.

```tsx
const {
  clearSelection,
  selectedRows,
  selection,
} = useDataTableSelection({
  data: attributeValuesQuery.data,
  getRowCheckboxAriaLabel: (value) => `Select ${value.name}`,
  getRowId: (value) => String(value.id),
  selectAllCheckboxAriaLabel: 'Select all attribute values',
});

<DataTable
  ariaLabel="Attribute values"
  columns={columns}
  data={attributeValuesQuery.data}
  getRowId={(value) => String(value.id)}
  selection={selection}
/>;
```

Always provide the same stable domain `getRowId` to the table and the hook.
Array indexes are not stable across sorting, filtering, pagination, or a data
refresh and can apply a selection to the wrong record.

The table adds a leading checkbox column automatically. Do not add a second
selection column to `columns`.

### Checkbox behavior

- A row checkbox selects or clears that row.
- The header checkbox selects or clears selectable rows on the current visible
  page. It is checked when all selectable page rows are selected and
  indeterminate when only some are selected.
- A row excluded by `getRowCanSelect` has no built-in checkbox. The header
  checkbox ignores it.
- Row and header checkboxes require meaningful accessible labels. Use labels
  that identify the record and the collection, not generic labels such as
  `Select`.
- `selectedRows` is derived from the hook's current `data`. It intentionally
  does not promise a cross-page collection of records.

### Pagination and server data

Select-all is page-local. In a client-paginated table, it affects the rendered
page rather than every loaded row. In a manually paginated table, it affects
only the current server response. Moving to another page does not select its
rows; `useDataTableSelection` resolves `selectedRows` only from the current
response, even if row-selection ids remain in state.

If a product requirement needs selection across pages, define an explicit
resource-level selection model before extending the shared table: whether it
stores ids or an inverted "all matching" query, how filters affect it, what the
bulk endpoint accepts, and how the UI communicates the scope. Do not change
the default select-all behavior to mean every loaded or matching record.

### Bulk-action lifecycle

Keep the bulk-action UI in the feature. Show it only when `selectedRows` is
non-empty, pass those rows or their ids to the confirmation flow, and call
`clearSelection` only after the mutation succeeds. Closing a dialog or a
failed request must preserve the selection so the user can retry.

## Advanced and legacy composition

Use `DataTableSelectionCell` and `DataTableSelectionColumnHeader` only when a
checkbox must be embedded beside feature-specific cell or header content. Pass
the TanStack `row`, `column`, and `table` objects through the helpers. The
feature must still pass `selectable`, stable `getRowId`, and accessible labels.

Do not create a raw checkbox column for new work. It duplicates the selection
contract and can easily drift on indeterminate state, disabled rows, labels, or
current-page behavior.

## Sorting and pagination

- Keep `columns`, `data`, and controlled `sorting` references stable. Hoist
  static columns and memoize derived data or dynamic columns.
- Use the default sorting behavior only when all rows needed for sorting are in
  `data`. With server sorting, use `manualSorting`, own `sorting` and
  `onSortingChange` in the feature, and refetch from that state.
- With client pagination, provide all rows in `data` and let `DataTable` derive
  the page. With server pagination, provide the current page, the total
  `pagination.count`, and `manualPagination`.
- Test server sorting without assuming local rows reorder before the new server
  response arrives.

## Required coverage

For shared DataTable changes, add behavior-focused unit coverage for the
affected public contract and update Storybook when its documented API changes.
Footer coverage should include standalone content, column mapping with empty
cells and selection, zero totals with empty data, and both footers alongside
pagination. Use Storybook/browser checks to verify spacing and alignment.
For a selectable feature, cover the meaningful user flow at the nearest useful
layer:

- accessible table and checkbox names
- individual selection, select-all, and indeterminate state when relevant
- excluded rows when `getRowCanSelect` is used
- current-page select-all when pagination is involved
- bulk-action visibility and clearing only after successful completion
- server sorting or pagination behavior when the feature uses it

Use Testing Library for component-local behavior, Storybook browser checks for
shared component states, and Playwright only for routed, composed app flows.

## Expandable row details

Use `rowDetails` for secondary content below a record. The table adds a leading
Show details / Hide details button and a detail row spanning all columns, including selection. Each
button exposes `aria-expanded` and controls a labelled region. Expanding a row
is independent of selecting it or editing its cells.
The details column fits its non-wrapping button and cell padding; spare table
width is available to the data columns.

```tsx
<DataTable
  ariaLabel="Products"
  columns={columns}
  data={products}
  getRowId={product => String(product.id)}
  rowDetails={{
    getLabel: product => product.name,
    render: product => <ProductDetails product={product} />,
  }}
/>
```

Expansion is uncontrolled by default. Supply `expandedRows` (a record of row IDs
to booleans) and `onExpandedRowsChange` when the feature must reveal a row after
validation. Use the same stable `getRowId` across updates, sorting, and pagination.
Multiple rows can be expanded independently. Details follow their parent rows
and do not count as separate records for selection or pagination.

With virtualization, the shared hook supplies `resizeRow`. The table observes
the parent and its open detail row together, using their combined height for
one virtual item. This replaces the normal single-row measurement. Focus in a
detail pins its parent. Each open detail counts as a separate semantic row in
`aria-rowcount` and `aria-rowindex`, even when skipped by the virtual range.
Store edits and expansion state outside mounted cells.

The internal [useVirtualizedRowDetails hook](../packages/ui/src/components/DataTable/useVirtualizedRowDetails.ts)
runs detail measurement only for virtualized tables with expandable rows.
When all details are collapsed, it skips the full row scan and uses the normal
row count and positions. Mounted parents still need height measurement because
wrapping and validation messages can resize them. Opening a detail computes
the number of expanded rows before each parent in the final table order.
The hook stops checking expansion flags at the first open row and reuses
offsets while the row model, expansion state and resize callback stay the same.
With a stable row model and resize callback, only the toggled parent replaces
its observer among rows that stay mounted. Rows entering or leaving the
virtual range attach or release their own observers. Reordering the model
rebinds measurements to the new indexes.

By default, collapsed details unmount. Set `keepMounted: true` for editors that
must retain field registration and local state while hidden. Only rows rendered
on the current page are mounted; the feature must own persistent form values
across pagination. Validation and decisions about which rows to open stay in the
feature. Expansion itself does not move focus into the details.

`getLabel` identifies the detail region and provides context for the toggle’s
accessible name (for example, “Show details: Coffee”). Expanded details share an
accent border with their toggle and retain the normal card background. Features can open
a row initially through `expandedRows`; subsequent user choices stay feature-owned.
An expanded group ends with a narrow 4px gap before the next record, separating
adjacent open groups and interrupting the accent border. This decorative border
does not add table rows or change the accessible record count.
