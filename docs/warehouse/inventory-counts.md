# Inventory counts

An inventory count compares the stock recorded for one warehouse with the
quantities counted by hand. Completing it writes the differences off as an
inventory loss or adds them as an inventory surplus.

## Current state

In Store, **Warehouse → Inventory counts** opens `/warehouse/inventory-counts`.
The page lists saved counts. The detail, creation, counting and completion
screens are not available yet, so count numbers are not links.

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

- [Route](../../apps/store/src/app/(protected)/warehouse/inventory-counts/page.tsx)
- [List view](../../apps/store/src/features/inventory-counts/list/InventoryCountsList/InventoryCountsListView.tsx), [behavior tests](../../apps/store/src/features/inventory-counts/list/InventoryCountsList/InventoryCountsListView.test.tsx) and [filter scenario](../../apps/store/e2e/InventoryCountsFilters.spec.ts)
- [Domain types](../../apps/store/src/lib/domain/inventory-counts/types.ts)
- [Browser requests](../../apps/store/src/lib/client/api/inventory-counts/index.ts) and [contract tests](../../apps/store/src/lib/client/api/inventory-counts/index.test.ts)
- [Server requests](../../apps/store/src/lib/server/api/inventory-counts/index.ts)
- [Query options](../../apps/store/src/lib/query/inventory-counts/inventoryCountsQueryOptions.ts)

## Open questions

- An entry cannot be saved without a counted quantity, so a draft cannot hold
  a list of products that are still to be counted.
- Responses do not link a completed count to the loss or surplus it created.
- The list response has no product count or discrepancy totals.
