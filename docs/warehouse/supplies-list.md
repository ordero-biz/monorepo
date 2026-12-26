# Supplies List Rules

Status: accepted for the current implementation. Updated: 2026-12-21.

The Supplies list (`/warehouse/supplies`) has one search field in the table card
header, below the **Supplies** heading and the results count chip.

## Search

- The service matches the start of the supply number or the supplier invoice
  number, ignoring case. It does not search by supplier, warehouse, comment or
  products.
- Submitting, clearing, the `search` URL parameter, the results count and the
  loading and error states follow the
  [Products list search](../product/products-list.md#search).
- When nothing matches, the table shows **No supplies match your search.**

## Implementation

`SuppliesListView` owns pagination and search through one
`usePaginationSearchParams` controller, so changing the page right after typing
keeps the search. `SuppliesList` adapts that controller with
`useControlledTablePagination` (passing `isPlaceholderData`), which preserves
out-of-range URL page correction without redirecting on stale search metadata.
`apps/store/e2e/SuppliesSearch.spec.ts` covers search by both numbers, empty
results, reload and clear.
