# Surplus detail

`/warehouse/surpluses/{id}` displays a saved inventory surplus in read-only
mode. Both **Save draft** and **Finalize surplus** in
`CreateSurplus` replace the creation route with `/warehouse/surpluses/{id}` once
the surplus is created, and clicking a surplus number in `/warehouse/surpluses`
navigates to the same detail route.

## Data and rendering

- **SSR prefetch:** `apps/store/src/app/(protected)/warehouse/surpluses/[id]/page.tsx`
  prefetches `GET /api/v1/inventory-surpluses/{id}` via `getServerSurplus` and
  `surplusQueryOptions`.
- **Client refresh:** `SurplusDetail` (`useSurplusQuery`) sets
  `refetchOnWindowFocus: 'always'`. If a background refresh fails with a
  terminal status (`403` or `404`), `SurplusDetail` hides any previously cached
  record and shows the retryable error card instead of leaving a deleted or
  inaccessible surplus visible.
- **Read-only view:** `SurplusReadOnly` renders the header (`surplusNumber` and
  `SurplusStatusChip`), summary card (`Warehouse`, `Surplus number`, `Source`,
  `Comment`), and the `Surplus entries` table (`Product`, `Barcode`, `Unit`,
  `Quantity`, `Unit price`, `Total`, `Comment`) with the backend-supplied
  `totalPrice` in the table footer.
- **Source link:** When `warehouseTransferId` is `null` or omitted, `Source`
  renders `Manual`; otherwise it links to `/warehouse/transfers/{warehouseTransferId}`.

## Known limitations

- Both `DRAFT` and `COMPLETED` surpluses currently render `SurplusReadOnly`.
  Editing, finalizing, and deleting a saved `DRAFT` surplus on the detail page
  are not implemented yet.

## Evidence and implementation references

- Route: `apps/store/src/app/(protected)/warehouse/surpluses/[id]/page.tsx` and
  `page.test.tsx`
- Components: `apps/store/src/features/surpluses/detail/SurplusDetail/` and
  `SurplusReadOnly/`
- Post-create redirect: `apps/store/src/features/surpluses/add/CreateSurplus/CreateSurplus.tsx`
- List link: `apps/store/src/features/surpluses/list/SurplusesList/columns.tsx`
