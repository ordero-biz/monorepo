# Products List Rules

Status: accepted for the current implementation. Updated: 2026-12-17.

The Products list (`/products`) shows either product variants or product groups.
One search field above the table works for both modes.

## Search

- Searching queries the whole catalog on the server, not the loaded page.
- The request starts 300 ms after typing stops, on Enter, or as soon as the
  field loses focus. Surrounding spaces are ignored.
- Escape or the clear button empties the search at once and keeps focus in the
  field. Screen readers hear how many products were found.
- A new search returns the list to the first page. The search stays when the
  mode or page size changes.
- The search is stored in the URL as `search`, so reload and shared links keep
  it. Searches replace the current history entry, so Back does not step through
  each typed word.
- The previous rows stay visible while results load, which keeps focus in the
  field.

| Mode | Fields matched by the service |
| --- | --- |
| Product Variants | Words in the name or description by prefix; SKU or barcode from the start |
| Product Groups | Words in the name or description by prefix |

Product groups cannot be found by SKU or barcode. If an operator sees **No
products match your search.** for a known SKU, switch to **Product Variants**.

## Implementation

`ProductsListView` owns pagination, mode and search. The shared
`useListSearch` hook holds the typed value and submits it through
`usePaginationSearchParams`, which keeps updates made before an earlier
navigation settles. The shared `ListSearchField` renders the field. Behavior is covered by
`apps/store/e2e/ProductsSearch.spec.ts`.
