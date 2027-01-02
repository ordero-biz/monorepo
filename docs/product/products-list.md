# Products List Rules

Status: accepted for the current implementation. Updated: 2026-12-27.

The Products list (`/products`) shows either **Variants** (default,
`listMode=variants`) or **Products** (`listMode=products`).
The top-level page header displays **Products** and **Add product** without a
single-item breadcrumb. The table card header shows the active mode heading
(`Variants` / `Products`) with a compact count chip on the left and the mode
toggle on the right, above the search field and the **Filters** button. Both
work for either mode.

## Variants columns

Variants mode shows **Name** (with SKU), **Status**, **Unit**, **Barcode**,
**Product** and **Created at**. **Name** links directly to that variant on its
parent product detail page (`/products/[id]?variant=[variantId]`). **Unit** is
formatted as `Name (symbol)` (or `Name` when symbol is empty) and is
non-sortable. **Product** is the parent product name from the `product` summary
of `GET /api/v1/products/variants`, linked to its detail page
(`/products/[id]`). That list response carries no attribute values, so the list has no
attributes column; attributes stay on the product detail page, which reads
`GET /api/v1/products/{id}/variants`. The list item type is
`ProductVariantListItem`.

## Search

- Searching queries the whole catalog on the server, not the loaded page.
- In default `auto` mode, the request starts 300 ms after typing stops, on
  Enter, or as soon as the field loses focus. Surrounding spaces are ignored.
  `useListSearch` also supports `mode: 'manual'` (waiting for `submitSearch()`,
  paired with `submitOnBlur={false}` on `ListSearchField` and `hasPendingSearch`
  for uncommitted edits).
- Escape or the clear button empties the search at once and keeps focus in the
  field.
- A compact results count chip sits next to the mode heading in the table card
  header in every loaded state (matching the Warehouse detail list header,
  e.g. `Products [78]`, `[0]` when empty, dimmed at reduced opacity while
  previous rows are still shown). The search field's magnifying glass icon
  pulses gently after 250 ms if the request is still in flight. Screen readers
  hear the settled filtered count via `ListSearchStatus`
  (`<output aria-live="polite" className="sr-only">`: `78 products found`,
  `0 products found`), which stays empty during `isPlaceholderData`.
- A new search returns the list to the first page. The search stays when the
  mode or page size changes.
- The search is stored in the URL as `search`, so reload and shared links keep
  it. Searches replace the current history entry, so Back does not step through
  each typed word.
- The previous rows stay visible while results load, which keeps focus in the
  field. On initial load (`isPending`), the search field and **Filters** button
  are rendered disabled. On error (`isError`), the heading and mode toggle
  remain (plus applied filters when a category is set, so users can clear them
  and focus moves to the mode heading), while the count chip and search field
  are omitted alongside the error message and **Retry** button.

| Mode | Fields matched by the service |
| --- | --- |
| Products (`listMode=products`) | Words in the name or description by prefix |
| Variants (`listMode=variants`) | Words in the name or description by prefix; SKU or barcode from the start |

Products mode cannot be searched by SKU or barcode. When a search in **Products**
mode has no matches, the empty state suggests switching to **Variants**.

## Filters

- **Filters** opens the right filters panel (`ListFiltersDrawer`). Its only
  section is **Category**, one or more categories picked with
  `CategoriesAsyncCombobox` (**All categories** when empty). The service returns
  products that belong to any of them or to their subcategories, so the field
  says **Subcategories are included**. Status tabs, if added, stay outside the
  panel.
- A choice applies at once, returns the list to the first page and is stored in
  the URL as one `categoryIds` per category, pushing a history entry so Back
  undoes it. Reload and shared links keep it. The categories stay when the mode,
  search or page size changes.
- While categories are set, the **Filters** button shows how many, the panel
  footer enables **Clear all** and shows the matching count (**Show N
  results**), and `ListAppliedFilters` shows **Category:** under the search
  field with a removable chip per category and a neutral **Clear all** text
  button.
- The page prefetches the categories from the URL, so the applied filter shows
  their names on the first render. A category that cannot be loaded is shown as
  **Unknown category**; the service still applies the filter, so an id that
  does not exist matches no products.
- With categories set, the empty state reads **No products match these
  filters.** / **No variants match these filters.**, except in **Products**
  mode when a search is also active (which keeps the SKU/barcode hint).

## Implementation

`ProductsListView` owns one `useListSearchParams` controller as the single
owner of the optimistic/in-flight `searchParams` snapshot (keeping newer intent
when an earlier navigation settles and clearing pending state on external
Back/Forward navigation). It passes the controller's `searchParams` and
`resetPagination` to `useProductsListMode`, `useProductsListCategories` and
`useListSearch` (`searchValue`, `submittedSearch`, `hasPendingSearch`), and
derives `filter` via `getProductsListFilter(searchParams)`. Accepted params
(`categoryIds`, `search`, `listMode`) are defined explicitly in
`lib/domain/products/{constants,types,url}.ts` using shared helpers from
`lib/utils/url.ts`. `useListSearch` holds only local draft input state and
submits through `resetPagination` via a ref so unrelated rerenders do not reset
the debounce timer. `ProductsList` adapts the view's pagination controller with
`useControlledTablePagination` (passing `isPlaceholderData`), so out-of-range
URL pages are replaced with the last available page once settled metadata
arrives. It renders the mode toggle, the shared `ListSearchField`, and
`ProductsListResultsCount` (which reuses `ListSearchStatus` for polite
screen-reader announcements) inside `DataTable`'s `header` slot. Unit tests cover `auto`/`manual` modes, `submitOnBlur`,
`hasPendingSearch`, `isPending` disabled state, `isError` layout, and the
count chip / live region. `apps/store/e2e/ProductsSearch.spec.ts` covers URL
sync, reload, empty search, mode switching, and clear.
`useProductsListCategories` derives `categoryIds` from the controller's
`searchParams` and resolves their names through `useCategoryQueries` (keeping
the picked names visible until the requests answer);
`apps/store/e2e/ProductsFilters.spec.ts` covers the panel, several categories,
first page, Back and Forward, reload and **Clear all**.
