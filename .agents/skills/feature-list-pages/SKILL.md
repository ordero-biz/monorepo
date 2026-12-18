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
| Server search in the URL | `lib/components/ListSearchField`, `lib/hooks/useListSearch.ts` and `features/products/list/ProductsList/ProductsListView.tsx` |

## Connect a server-paginated table

For new responsive table behavior consult [Modern Web Guidance](../modern-web-guidance/SKILL.md). Trace slow sorting, bulk selection or rendering large collections with [web performance](../web-performance/SKILL.md).

Use equivalent helpers in the target app. The named URL and pagination helpers below are local to Store. Verify the target's page numbering and response shape before adapting this pattern.

1. For backend work follow [platform-http-requests](../platform-http-requests/SKILL.md) first. Normalize awaited `searchParams` with `getPaginationSearchInput` from `lib/utils/url.ts` and parse resource-specific filters in `lib/domain/<resource>/url.ts`. Pass the same normalized input to server prefetch and the hydrated feature. Keep filters that change results in the key.
2. Export the list and header or coordinating view through the feature barrel. Keep add links or dialog triggers in the header, query and selection state in the client list, row definitions in `columns.tsx`. Use [feature-page-layout](../feature-page-layout/SKILL.md) for navigation and action bars.
3. For a simple list call `useTablePagination({ pageMetadata: query.data?.page, paginationInput })` before conditional returns. Render pending, failure with Retry calling `refetch`, then `DataTable` with `ariaLabel`, `emptyMessage`, `data` from `content`, `manualPagination`, `pagination` and stable `getRowId`. Distinguish no matches from a failed request.
4. URL and feature pages start at **1**. Table pages and server page metadata start at **0**. `getPaginationSearch` converts for transport and preserves repeated sort values. `getTablePagination` adapts callbacks and uses `totalElements`. Never decrement twice or paginate the response again. `useTablePagination` also corrects out-of-range pages with replace only when metadata matches the requested page and size.

## Coordinate filters and columns

- When several controls share pagination, own one `usePaginationSearchParams` controller and pass it to `getTablePagination`. This lower-level adapter alone does not correct out-of-range pages. Use `resetPagination({ updateSearchParams })` for atomic mode/filter changes. Preserve size and unrelated params, reset page, clear obsolete sort and scoped filters. Check Back/Forward. Warehouse view switching has its own helper.
- Prefetch the selected dataset and enable only its client query, or mount the active list. Derive loading, errors, counts and rows from that same dataset. Warehouse transfer filters require both valid direction and status. Keep independent summaries outside paged rows.
- Server search: use `ListSearchField` in the table's `header` slot with `useListSearch`. The hook debounces typing, submits on Enter or blur and starts again from page 1 without one history entry per word. Pass the same filter to server prefetch, the client request and the query key. Render the header in every state and keep the previous page with `keepPreviousData`, so loading neither remounts the field nor drops focus. Announce the result count with `ListSearchStatus`.
- Hoist static `DataTableColumnDef` arrays. Memoize dynamic definitions, derived rows and controlled sorting with their real dependencies. Use `manualSorting` and controlled `sorting` / `onSortingChange` for server ordering. Sorting one server page locally misrepresents the collection.
- Use `DataTableCell` and `DataTableColumnHeader` where appropriate. Define sizing in column `meta.width` or `meta.minWidth`. Use the table's `header` slot for controls outside horizontal scrolling, `footerColumns` keyed by column ID for aligned totals and `footer` for standalone content. Identify whether totals cover loaded entries or all records. Warehouse inventory value comes from detail `totalPrice` even on an empty stock page.
- Use `rowDetails` with `getLabel` and `render`. Control `expandedRows` and `onExpandedRowsChange` when validation must reveal rows. `keepMounted` preserves collapsed editors only on rendered pages. Keep values outside cells for pagination and incremental rendering.

## Select and act

Supply `useDataTableSelection` the displayed data, the table's same stable ID function, specific row and select-all labels and optional `getRowCanSelect`. Pass its `selection` to `DataTable`. Reserve custom selection cells for embedded layouts. Header selection covers eligible rows on the current page. `selectedRows` resolves against supplied data, so retained IDs are insufficient for cross-page commands.

Show bulk actions only with selected rows. Snapshot the targets for confirmation separately from a single-row action. Keep selection through cancellation or failure. Clear on confirmed success or explicit Clear, then reconcile affected caches and the last page. For unsaved lines use [editable rows](../feature-form-architecture/references/editable-rows.md).

Prove initial hydration, page and size changes, invalid URL recovery, filter changes, retry, empty results and selection scope as applicable. Exercise a partial selection, excluded rows, a failed delete and a successful retry. See `apps/store/e2e/CategoryPagination.spec.ts` and `WarehouseStockPagination.spec.ts` for routed behavior.
