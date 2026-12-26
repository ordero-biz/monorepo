---
name: feature-list-pages
description: Build resource lists, card collections and nested tables in any app, including server pagination, URL filters, sorting, expandable rows, current-page selection and bulk actions.
---

# Feature list pages

Start in the owning app's `src/features/<resource>/list`. Choose the layout and data flow by interaction. Keep the query, loading, retry and empty states in the feature. Use the app's own route helpers and query infrastructure. Treat paths below as examples within each app's `src`.

For a small collection of independent items, see Platform's `features/stores/list/StoresList.tsx`. It uses a client query, renders cards keyed by record ID and keeps the create action available when the list is empty. Its page and layout own composition and introductory text.

For tabular data use `DataTable` from `@ordero/ui` and read [the table contract](../../../docs/data-tables.md). For local pagination supply the complete dataset. For server pagination use the current response and its total count. These Store examples illustrate different table workflows.

| Need | Start here |
| --- | --- |
| Simple paginated list | `app/(protected)/warehouse/transfers/page.tsx` and `features/transfers/list/TransfersList` |
| Row and bulk delete | `features/attributes/list/AttributesList` and `features/attributes/shared/DeleteAttributes` |
| Two datasets on one page | `features/products/list/ProductsList/ProductsListView.tsx` and its mode hook |
| Nested collections and summary filters | `features/warehouses/detail/WarehouseDetail` and `lib/domain/warehouses/url.ts` |
| Server search in the URL | `lib/components/ListSearchField`, `lib/hooks/useListSearch.ts` and `features/supplies/list/SuppliesList/SuppliesListView.tsx`; with a mode toggle, `features/products/list/ProductsList/ProductsListView.tsx` |

## Connect a server-paginated table

For new responsive table behavior consult [Modern Web Guidance](../modern-web-guidance/SKILL.md). Trace slow sorting, bulk selection or rendering large collections with [web performance](../web-performance/SKILL.md).

Use equivalent helpers in the target app. The named URL and pagination helpers below are local to Store. Verify the target's page numbering and response shape before adapting this pattern.

1. For backend work follow [platform-http-requests](../platform-http-requests/SKILL.md) first. Normalize awaited `searchParams` with `getPaginationSearchInput` from `lib/utils/url.ts` and parse resource-specific filters in `lib/domain/<resource>/url.ts`. Pass the same normalized input to server prefetch and the hydrated feature. Keep filters that change results in the key.
2. Export the list and header or coordinating view through the feature barrel. Keep the page title concise (e.g. `Products`, not `Products list`), omit single-item breadcrumbs on top-level list pages, and keep add links or dialog triggers in the header. Place dataset/mode toggles on the right of the table card header row alongside the `<h2>` mode/resource heading and count chip, above the search bar. Keep query and selection state in the client list, row definitions in `columns.tsx`. Use [feature-page-layout](../feature-page-layout/SKILL.md) for navigation and action bars.
3. For a simple list call `useTablePagination({ pageMetadata: query.data?.page, paginationInput })` before conditional returns. Render pending, failure with Retry calling `refetch`, then `DataTable` with `ariaLabel`, `emptyMessage`, `data` from `content`, `manualPagination`, `pagination` and stable `getRowId`. Distinguish no matches from a failed request.
4. URL and feature pages start at **1**. Table pages and server page metadata start at **0**. `getPaginationSearch` converts for transport and preserves repeated sort values. `getTablePagination` adapts callbacks and uses `totalElements`. Never decrement twice or paginate the response again. Every server-paginated list must keep out-of-range URL page correction (replacing `page > lastPage` with `lastPage`, or `1` when empty, only when metadata matches the requested page and size). `useTablePagination` and `useControlledTablePagination` handle this automatically; pass `isPlaceholderData: query.isPlaceholderData` when using `keepPreviousData` so stale metadata never triggers a false redirect.

## Coordinate filters and columns

- When several controls share pagination (e.g. search or mode toggles), own one `usePaginationSearchParams` controller in the view and pass it to `useControlledTablePagination({ isPlaceholderData: query.isPlaceholderData, pageMetadata: query.data?.page, pagination })` in the list component. Do not call `useTablePagination` in the list (that creates a second independent URL controller), and avoid calling the lower-level `getTablePagination` alone because it omits out-of-range URL page correction. Use `resetPagination({ updateSearchParams })` for atomic mode/filter changes. Preserve size and unrelated params, reset page, clear obsolete sort and scoped filters. Check Back/Forward. Warehouse view switching has its own helper.
- Prefetch the selected dataset and enable only its client query, or mount the active list. Derive loading, errors, counts and rows from that same dataset. Warehouse transfer filters require both valid direction and status. Keep independent summaries outside paged rows.
- Server search: render `ListSearchField` directly inside the list component's `DataTable` `header` slot (in a `w-full` wrapper so it spans the flex header row), wired to `useListSearch` from the view. Default to `mode: 'auto'` (debounced submit with optional `debounceMs`, default `300`, Enter submits immediately, `submitOnBlur` true); use `mode: 'manual'` only for expensive queries or multi-field filter forms (with `submitOnBlur={false}` and `hasPendingSearch` for uncommitted edits). The hook exposes `submittedSearch` (URL/API query) and `searchValue` (input value), uses a ref for `resetPagination` so unrelated rerenders do not reset the debounce timer, and replaces history entries without one entry per word. Pass the same filter to server prefetch, the client request and the query key. Keep previous rows with `keepPreviousData` so typing never remounts the field or drops focus; disable the field during initial `isPending` and omit it on `isError`.
- Filters: put every filter except status tabs in `ListFiltersDrawer` (built on `Drawer` from `@ordero/ui`), next to the search field, with one `ListFiltersSection` per filter. Pass `activeCount` for the trigger badge and the reset dot, and `onReset` to clear them. Filters apply as they change, reset the page and push a history entry; below `sm` the panel covers the list, so its footer shows **Show results** to close it. Under the toolbar, `ListAppliedFilters` lists the applied values with remove buttons and **Clear**. Keep each filter in the URL, parse it in `lib/domain/<resource>/url.ts`, and prefetch whatever the applied chips need to show names on the first render. Example: the category filter in `features/products/list/ProductsList` (`hooks/useProductsListCategory.ts`).
- Results count: show the total count as a soft `Chip` next to the table card's `<h2>` mode/resource heading (matching `WarehouseDetailListHeader`), alongside right-aligned mode toggles, with `tabular-nums`, dimming the previous count (`opacity-50`) while `isPlaceholderData` is true so the header never shifts or flickers. Pass `isLoading={query.isPlaceholderData}` to `ListSearchField` so its magnifying glass icon pulses (`animate-pulse motion-reduce:animate-none`) after a 250 ms delay for slow requests. Pair it with `ListSearchStatus` (a mounted `<output aria-live="polite" className="sr-only">`) that announces only settled filtered counts (`78 products found`, `0 products found`).
- Hoist static `DataTableColumnDef` arrays. Memoize dynamic definitions, derived rows and controlled sorting with their real dependencies. Use `manualSorting` and controlled `sorting` / `onSortingChange` for server ordering. Sorting one server page locally misrepresents the collection.
- Use `DataTableCell` and `DataTableColumnHeader` where appropriate. Define sizing in column `meta.width` or `meta.minWidth`. Use the table's `header` slot for controls outside horizontal scrolling, `footerColumns` keyed by column ID for aligned totals and `footer` for standalone content. Identify whether totals cover loaded entries or all records. Warehouse inventory value comes from detail `totalPrice` even on an empty stock page.
- Use `rowDetails` with `getLabel` and `render`. Control `expandedRows` and `onExpandedRowsChange` when validation must reveal rows. `keepMounted` preserves collapsed editors only on rendered pages. Keep values outside cells for pagination and incremental rendering.

## Select and act

Supply `useDataTableSelection` the displayed data, the table's same stable ID function, specific row and select-all labels and optional `getRowCanSelect`. Pass its `selection` to `DataTable`. Reserve custom selection cells for embedded layouts. Header selection covers eligible rows on the current page. `selectedRows` resolves against supplied data, so retained IDs are insufficient for cross-page commands.

Show bulk actions only with selected rows. Snapshot the targets for confirmation separately from a single-row action. Keep selection through cancellation or failure. Clear on confirmed success or explicit Clear, then reconcile affected caches and the last page. For unsaved lines use [editable rows](../feature-form-architecture/references/editable-rows.md).

Prove initial hydration, page and size changes, invalid URL recovery, filter changes, retry, empty results and selection scope as applicable. Exercise a partial selection, excluded rows, a failed delete and a successful retry. See `apps/store/e2e/CategoryPagination.spec.ts` and `WarehouseStockPagination.spec.ts` for routed behavior.
