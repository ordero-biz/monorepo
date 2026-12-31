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
- **Product editing.** Create and edit use the [same collection field](../forms.md#large-editable-collections).
  The product count includes partial rows. Totals include only complete rows.
  A zero unit cost is valid. [Virtualized rows](../data-tables.md#current-usage)
  still participate in selection, draft refresh, validation and saving. After rejection, the action bar links to the first
  invalid product and displays notices without an editable target.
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
  (`Warehouse`, `Source`, `Created`, `Completed`, `Comment`; the surplus number is shown only in the header; `Created` and `Completed` show the date and time with the user, formatted like the transfer detail log), and the
  `Surplus entries` table (`Product`, `Barcode`, `Quantity` with its unit,
  `Unit price`, `Total`, `Comment`) with the backend-supplied `totalPrice` in
  the table footer. Refreshes update the read-only view when they return a
  completed surplus at the same or a newer version, including changes to
  display data such as the warehouse name.
- **Source link:** When `warehouseTransfer` is `null` or omitted, `Source`
  renders `Manual`. For a surplus posted by a transfer acceptance
  (`type: FROM_TRANSFER`), it links to
  `/warehouse/transfers/{warehouseTransfer.id}` in a new tab
  (`target="_blank"`, `rel="noopener noreferrer"`), shows
  `Transfer {transferNumber}` (or `Transfer` when `transferNumber` is empty) as
  the link text, and reveals an external-link icon on hover/focus (with
  screen-reader text `(opens in a new tab)`). The backend also returns a
  duplicate `warehouseTransferId`; Store reads only the `warehouseTransfer`
  reference, as losses do.

## Delete a draft

On a saved `DRAFT` surplus, open the header actions menu and choose **Delete
surplus**. The action is disabled while a save or finalization is in progress.
Completed surpluses are read-only.

The confirmation dialog shows the surplus number when available. Choose
**Close** to keep the draft and any unsaved edits, or **Delete** to confirm.
The editor blocks Save draft and Finalize surplus while the dialog is open.
During deletion, the dialog shows **Deleting...** and prevents dismissal and
repeat confirmation.

- **Success** shows **Surplus was deleted.**, removes the cached detail, and
  invalidates the surplus lists so they reload without the deleted draft. The
  app replaces the detail page with `/warehouse/surpluses` in browser history,
  so Back skips the deleted page.
- **Failure** shows an error message and keeps the confirmation open on the
  detail page. The user can retry deletion or close the dialog and continue
  editing. Unsaved edits are preserved.

## Evidence and implementation references

- Route: `apps/store/src/app/(protected)/warehouse/surpluses/[id]/page.tsx` and
  `page.test.tsx`
- Components: `apps/store/src/features/surpluses/detail/SurplusDetail/`,
  `UpdateSurplus/`, `DeleteSurplus/`, `SurplusProductsComparison/`, and
  `SurplusReadOnly/`
- Client API: `apps/store/src/lib/client/api/surpluses/index.ts`
- Post-create redirect: `apps/store/src/features/surpluses/add/CreateSurplus/CreateSurplus.tsx`
- List link: `apps/store/src/features/surpluses/list/SurplusesList/columns.tsx`
