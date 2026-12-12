# Surplus detail

`/warehouse/surpluses/{id}` displays and edits a saved inventory surplus. Both
**Save draft** and **Finalize surplus** in `CreateSurplus` replace the creation
route with `/warehouse/surpluses/{id}` once the surplus is created, and clicking
a surplus number in `/warehouse/surpluses` navigates to the same detail route.

## Data and rendering

- **SSR prefetch:** `apps/store/src/app/(protected)/warehouse/surpluses/[id]/page.tsx`
  prefetches `GET /api/v1/inventory-surpluses/{id}` via `getServerSurplus` and
  `surplusQueryOptions`.
- **Client refresh:** `SurplusDetail` (`useSurplusQuery`) sets
  `refetchOnWindowFocus: 'always'`. If a background refresh fails with a
  terminal status (`403` or `404`), `SurplusDetail` hides any previously cached
  record and shows the retryable error card instead of leaving a deleted or
  inaccessible surplus visible.
- **Draft editing:** When `status` is `DRAFT`, `UpdateSurplus` renders
  `SurplusEditorForm` with the current `baseline` and saves changes via
  `PATCH /api/v1/inventory-surpluses/{id}` (`updateSurplus`) using
  `expectedVersion` and only changed fields from `getSurplusUpdateChanges`.
  Saving with no changes shows `No changes to save.` without sending a request.
- **Finalization:** Clicking **Finalize surplus** opens a confirmation dialog.
  Confirming sends `status: 'COMPLETED'` (along with any unsaved edits),
  invalidates the surpluses list plus the target warehouse's stock and detail
  queries, updates the detail cache, and switches the view to `SurplusReadOnly`.
- **Versioned refresh & conflicts:** `FormConflictResolver` compares the editor
  `baseline` against refreshed `surplus` versions. Untouched forms refresh
  silently; dirty forms preserve local edits and surface a dismissible
  `Surplus changed` dialog with `SurplusProductsComparison` for resolving
  conflicting fields or product lists. A save rejected with `409` refreshes
  the surplus so the user can review and apply the newer version before
  retrying. If the surplus is finalized elsewhere,
  `FormConflictResolver` shows a `Surplus finalized` notice and blocks further
  saves while keeping unsaved edits visible.
- **Read-only view:** When `status` is `COMPLETED`, `SurplusReadOnly` renders
  the header (`surplusNumber` and `SurplusStatusChip`), summary card
  (`Warehouse`, `Surplus number`, `Source`, `Comment`), and the
  `Surplus entries` table (`Product`, `Barcode`, `Unit`, `Quantity`,
  `Unit price`, `Total`, `Comment`) with the backend-supplied `totalPrice` in
  the table footer. Refreshes update the read-only view when they return a
  completed surplus at the same or a newer version, including changes to
  display data such as the warehouse name.
- **Source link:** When `warehouseTransferId` is `null` or omitted, `Source`
  renders `Manual`; otherwise it links to `/warehouse/transfers/{warehouseTransferId}`.

## Known limitations

- Deleting a saved `DRAFT` surplus on the detail page is not implemented yet.

## Evidence and implementation references

- Route: `apps/store/src/app/(protected)/warehouse/surpluses/[id]/page.tsx` and
  `page.test.tsx`
- Components: `apps/store/src/features/surpluses/detail/SurplusDetail/`,
  `UpdateSurplus/`, `SurplusProductsComparison/`, and `SurplusReadOnly/`
- Client API: `apps/store/src/lib/client/api/surpluses/index.ts`
- Post-create redirect: `apps/store/src/features/surpluses/add/CreateSurplus/CreateSurplus.tsx`
- List link: `apps/store/src/features/surpluses/list/SurplusesList/columns.tsx`
