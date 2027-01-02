# Inventory counts

An inventory count compares the stock recorded for one warehouse with the
quantities counted by hand. Completing it writes the differences off as an
inventory loss or adds them as an inventory surplus.

## Current state

In Store, **Warehouse → Inventory counts** opens `/warehouse/inventory-counts`.
The page lists saved counts. **Add inventory count** opens
`/warehouse/inventory-counts/add`, where a draft can be created. The detail,
counting and completion screens are not available yet, so count numbers are not
links.

## Inventory counts list

Each row shows the count number, warehouse, status and the start, completion
and creation dates. A date that is not set yet shows `-`. Dates use the UTC
calendar day.

- The **Filters** panel narrows the list to one status (**Draft**, **In
  progress** or **Completed**) and one warehouse. Applied values appear under
  the header and can be removed there. **Clear all** clears both.
- Both filters are stored in the URL as `status` and `warehouseId`, return the
  list to page 1 and stay when the page or page size changes. Unknown values
  are ignored.
- The results count next to the heading covers all pages.
- **Created at** sorts the rows on the current page only.
- With filters applied, an empty result shows **No inventory counts match these
  filters.** Otherwise it shows **No inventory counts found.** A failed request
  offers **Retry**.

The service has no search by number, so the list has no search field.

## Create an inventory count

**Save draft** creates a `DRAFT` count, shows **Inventory count draft created.**
and returns to the list. A saved draft cannot be opened yet.

| Field | Rule |
| --- | --- |
| Warehouse | Required. Draft warehouses are listed but cannot be selected. |
| Count number | Required, at most 255 characters after trimming. A number that is already used is reported on the field. |
| Comment | Optional. |
| Product | Chosen from the stock lines of the selected warehouse, including lines with zero stock. A product can be added once. |
| Counted quantity | Optional in a draft. A whole number, zero or more, with no upper limit from stock. Zero means nothing was found, so an empty field is sent without a quantity. |
| Row comment | Optional. |

- A draft can be saved without products. An empty row is ignored.
- **Waiting for the backend:** it still rejects a product without a counted
  quantity. Until that changes, such a draft is not saved and the error is shown
  on the quantity field.
- **In stock** shows the quantity loaded with the picker. The backend sets the
  expected quantity itself when the draft is saved.
- Changing or clearing the warehouse after a product is picked asks for
  confirmation, because it removes all rows.
- Errors on a row are shown in its cells and summarized in the action bar.
  Errors that do not belong to a field appear as a notification. Entered values
  stay after a failed save.
- The surplus unit price is not asked for here. It is needed only to complete a
  count.

## Statuses

| Status | Meaning |
| --- | --- |
| `DRAFT` | The count is being prepared. Stock can still move. |
| `IN_PROGRESS` | Counting has started and stock changes in the warehouse are blocked. |
| `COMPLETED` | Differences are posted to stock and the count is closed. |

## Backend rules

- A count can be created as `DRAFT` or `IN_PROGRESS`. It cannot return to
  `DRAFT` after it starts, and only the separate complete request closes it.
- A warehouse can have one `IN_PROGRESS` count at a time. The block covers the
  whole warehouse, including products that are not in the count. Blocked
  operations fail with `WAREHOUSE_INVENTORY_COUNT_IN_PROGRESS`.
- The warehouse is chosen on creation and cannot be changed by an update.
- The backend takes `expectedQuantity` from stock. The client sends only
  `actualQuantity`, which is required for every entry and can be zero.
- Every product needs a stock record in the chosen warehouse and can appear
  only once.
- Starting a draft refreshes `expectedQuantity` and clears surplus prices that
  no longer apply.
- Only an `IN_PROGRESS` count with at least one entry can be completed.
- `surplusUnitPrice` is required on completion when more was counted than
  expected, and rejected when there is no surplus.
- Update, complete and delete require `expectedVersion`. A stale version fails
  with `INVENTORY_COUNT_VERSION_CONFLICT`.
- `DRAFT` and `IN_PROGRESS` counts can be deleted.

## Data and implementation

| Action | Request |
| --- | --- |
| List | `GET /api/v1/inventory-counts`, with optional `warehouseId` and `status` filters |
| Detail | `GET /api/v1/inventory-counts/{id}` |
| Create | `POST /api/v1/inventory-counts` |
| Update | `PATCH /api/v1/inventory-counts/{id}` |
| Complete | `POST /api/v1/inventory-counts/complete?id=&expectedVersion=` |
| Delete | `DELETE /api/v1/inventory-counts?id=&expectedVersion=` |

Complete and delete take the ID and version as query parameters and send no
body, unlike the other warehouse documents.

- [List route](../../apps/store/src/app/(protected)/warehouse/inventory-counts/page.tsx) and [creation route](../../apps/store/src/app/(protected)/warehouse/inventory-counts/add/page.tsx)
- [List view](../../apps/store/src/features/inventory-counts/list/InventoryCountsList/InventoryCountsListView.tsx), [behavior tests](../../apps/store/src/features/inventory-counts/list/InventoryCountsList/InventoryCountsListView.test.tsx) and [filter scenario](../../apps/store/e2e/InventoryCountsFilters.spec.ts)
- [Creation page](../../apps/store/src/features/inventory-counts/add/CreateInventoryCount/CreateInventoryCount.tsx) and [behavior tests](../../apps/store/src/features/inventory-counts/add/CreateInventoryCount/CreateInventoryCount.test.tsx)
- [Editor form](../../apps/store/src/features/inventory-counts/shared/InventoryCountEditorForm/InventoryCountEditorForm.tsx) and [validation](../../apps/store/src/features/inventory-counts/shared/InventoryCountEditorForm/validations.ts)
- [Domain types](../../apps/store/src/lib/domain/inventory-counts/types.ts)
- [Browser requests](../../apps/store/src/lib/client/api/inventory-counts/index.ts) and [contract tests](../../apps/store/src/lib/client/api/inventory-counts/index.test.ts)
- [Server requests](../../apps/store/src/lib/server/api/inventory-counts/index.ts)
- [Query options](../../apps/store/src/lib/query/inventory-counts/inventoryCountsQueryOptions.ts)

## Open questions

- An entry cannot be saved without a counted quantity, so a draft cannot hold
  a list of products that are still to be counted.
- Responses do not link a completed count to the loss or surplus it created.
- The list response has no product count or discrepancy totals.
