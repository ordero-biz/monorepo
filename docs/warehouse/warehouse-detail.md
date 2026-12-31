# Warehouse Detail Business Rules and UX Decisions

Status: accepted for the current implementation. Updated: 2026-12-31.

The warehouse detail page helps store operators see the value of stock held in
one warehouse and inspect the products contributing to that value. It shows
warehouse identity and status, an inventory value summary, warehouse details,
and a switchable, paginated Products / Supplies / Transfers list.

## Inventory value

The summary is labelled **Inventory value** and uses **At cost** as its visible
valuation basis. This represents the cost of stock held in the warehouse.
It does not represent sales revenue, profit, or expected revenue.

Cost-based and selling-price valuations answer different questions:

| Basis | Meaning | Current product decision |
| --- | --- | --- |
| At cost | Money invested in the stock held in the warehouse. | Display this basis. |
| At selling price | The retail value of that stock at its selling prices. | Not implemented; would require an explicit separate metric. |

Conceptually, stock value is quantity multiplied by the corresponding unit
cost, summed across stock records. The backend owns the actual valuation
calculation. The frontend displays its aggregate and does not reconstruct a
costing method from the product table.

The summary always covers the **entire warehouse**, including records on other
product pages. Changing the table page or page size must not change its scope.

## Data and display contract

| Display | Source | Rule |
| --- | --- | --- |
| Inventory value | `GET /api/v1/warehouses/{id}` → `totalPrice` | Use the warehouse aggregate directly. Never sum the loaded table page. |
| Stock value for a row | `GET /api/v1/warehouses/{id}/stock` → `content[].totalPrice` | Display the backend's value for that stock record. |
| Quantity and unit | `content[].quantity` and `content[].unitOfMeasurement` | Keep the quantity associated with its unit. |
| List totals | Selected response → `page.totalElements` | Pagination shows the total number of matching records across pages. |
| Supply value for a row | `GET /api/v1/warehouses/{id}/supplies` → `content[].totalPrice` | Show the supply document value, labelled **Supply value**. This is not current stock value. |
| Warehouse transfers | `GET /api/v1/warehouses/{id}/transfers`, or `/transfers/incoming` and `/transfers/outgoing` under the same warehouse path with a `status` filter → `content[]` | Show the counterpart warehouse and an **In** / **Out** direction chip. |
| Warehouse transfers summary | `GET /api/v1/warehouses/{id}/transfers/summary` (`statuses=DRAFT`, `IN_TRANSIT`, `REJECTED`) → optional `incoming[]` and `outgoing[]` | Show **Incoming** and **Outgoing** counts grouped by status for the whole warehouse. |
| Currency | Existing app money formatter | Display dollar-formatted amounts and an explicit `USD` code in the summary. |

Stock rows are keyed by product variant and unit of measurement together for
compatibility with existing stock records. The product pagination total
therefore counts stock records rather than assuming distinct product variants.

The API fields retain their `totalPrice` names. User-facing labels express
their meaning without requiring a backend field rename.

USD is currently fixed in the app formatter; the warehouse response does not
provide a currency field. Currency selection or conversion is not implemented.

## UX decisions and rationale

| Decision | Rationale |
| --- | --- |
| Use **Inventory value** for the summary and **Stock value** for table amounts. | Distinguish stock valuation from an item's selling price or an order total. |
| Keep **At cost** and the currency visible. | Users need both to interpret the amount without opening another control. |
| Place a green summary card beside warehouse details, above the table. | Users can see the total before inspecting its contributing stock records. |
| Use the shared Card with its primary color and filled variant. | Keep the summary's tint, shadow, radius, and padding consistent with the design system. |
| Do not add a tooltip to the summary card. | The essential explanation is already visible in its label and supporting text. |
| Show the warehouse total only in the summary card. | Repeating the same total in the table footer adds no information. |
| Do not show a combined quantity total. | Quantities with different units, such as grams and boxes, cannot be meaningfully added together. |
| Right-align product quantities and stock values; left-align Supply value in both supply lists. Use tabular numerals. | Keep alignment consistent within each list type. |
| Keep the active list title and total record count on the left of the DataTable header, with the Products / Supplies / Transfers ToggleButton group on the right. | Preserve collection context and show its size while keeping the switcher separate and outside horizontal scrolling. |
| Show a returning transfer as incoming for its source warehouse. | The source warehouse waits for the goods and receives the return, so an outgoing label would point the wrong way. |
| Stack inventory value, warehouse details, and products on narrow screens. | Preserve the reading order when the summary and details cannot fit side by side. |

The responsive warehouse content is implemented. Mobile app navigation remains
a separate task; the existing desktop sidebar still limits the full page's
usability on phone screens.

## Products / Supplies / Transfers switching

- The header displays **Products**, **Supplies**, or **Transfers** with the
  active response’s `page.totalElements`. This is the total record count across
  all pages. Show zero for an empty list; omit the count until a response is
  available.
- Products is the default view. The existing `ToggleButton.Group` provides
  single selection; pressing the selected item does not clear the selection.
- Store the selection in `view=products`, `view=supplies`, or `view=transfers`.
  Missing or invalid values resolve to Products. Reload and browser history
  restore the URL view.
- Switching resets the page to 1, preserves page size, and clears sorting
  because the lists have different fields. This follows ProductsList's
  reset-on-switch behavior; independent remembered pages are not implemented.
- Only the selected list is fetched and prefetched on the server. All lists
  use the existing same-origin authenticated proxy and pagination conventions.
  When `view=transfers` is active, the transfers summary is prefetched and
  queried alongside the transfers page; it is not requested in the Products or
  Supplies views.
- The supplies endpoint defines warehouse membership. Do not filter a global
  supplies page in the browser or repeat the Warehouse column.
- Supply numbers link to supply details. Both supply tables share the order:
  Supply number, Supplier, Invoice number, Supply value, Created at. The global
  list adds Warehouse and Status after Supplier; the warehouse list omits both.
- Supply value uses the currency sign in each formatted amount; do not append
  `(USD)` to its heading. Supply number and created date are required strings.
  A nullable invoice number displays a dash. Response fields are required,
  with explicit nulls for nullable values; `totalQuantity` is no longer returned.
- The transfers endpoint defines warehouse membership. Transfer numbers link to
  transfer details. The warehouse transfers table displays: Transfer number,
  Warehouse, Status, Created at. Instead of repeating the current warehouse, the
  Warehouse column shows an **In** or **Out** chip beside the counterpart
  warehouse name.
- Direction in the chip and summary follows where the goods move. A
  **Returning** (`REJECTED`) transfer travels back to its source warehouse, so
  the source warehouse sees it as **In** / **Incoming** and the destination as
  **Out** / **Outgoing**. The backend still files it under the transfer's own
  direction, so the summary reads the opposite `incoming[]` / `outgoing[]`
  entry and the URL filter keeps the backend direction. **Returned** transfers
  keep their original direction. The mapping lives in
  `lib/domain/warehouses/transferDirection.ts`.
- Below the Transfers title and switcher, **Transfers summary** groups
  warehouse-wide counts by **Draft**, **In transit**, and **Returning**
  (`REJECTED`), with **Incoming** and **Outgoing** counts in each group. Omitted
  directions and statuses count as zero. Zero-count buttons are disabled unless
  selected.
- Selecting a summary count filters the table by `direction` and `status` in
  the URL and resets pagination to page 1. Selecting it again clears the
  filter. Switching to another list also clears the transfer filter.
- Inventory value and warehouse details remain visible with the same meaning
  in all views. Do not replace inventory value with a sum of supply values.
- The switcher stays available while any list loads, fails, or is empty.
  An empty supplies response displays **No supplies for this warehouse yet.**
  An empty transfers response displays **No transfers for this warehouse yet.**
  An empty filtered response displays **No transfers match this filter.**
- Warehouse supply and transfer query keys—including the warehouse transfers
  summary key—nest under their respective list prefixes
  (`suppliesQueryKeys.list` and `transfersQueryKeys.list`). Supply and transfer
  writes therefore invalidate warehouse lists and transfer summaries along with
  the global lists.

## Empty and error states

- A total of `0` is a valid value and displays as **$0.00 USD**.
- The warehouse total is a required number. The inventory card always displays
  the amount and currency; it has no missing or null total state.
- An empty stock list displays **No products found in this warehouse.**
- While warehouse details load, show the warehouse loading state. A failed
  warehouse request shows an error and a Retry action.
- Stock-list loading and failure states belong to the products section. A
  stock-list failure must not hide an already loaded warehouse inventory value.
- The transfers summary is supplementary: while loading or if its request fails,
  it renders nothing and leaves load-error reporting to the transfers list.
- Empty address, comment, or barcode values display a dash. Empty SKU or missing
  unit-symbol values are omitted. SKU and barcode are required strings;
  address is required but nullable.

## Warehouse create and edit business rules

Confirmed against `POST /api/v1/warehouses` and `PATCH /api/v1/warehouses/{id}`:

- **Required, unique name:** Warehouse names must not be blank
  (`VALIDATION_ERROR` / `WAREHOUSE_NAME_MUST_NOT_BE_BLANK`) and must be unique
  (`409` `WAREHOUSE_NAME_ALREADY_EXISTS`), mapped inline to the `name` field.
- **Active warehouse name and status lock:** Once activated, a warehouse's name
  and status cannot be edited (`409` `WAREHOUSE_MODIFICATION_NOT_ALLOWED`); the
  edit dialog hides the name input and allows updating address and comment only.
- **Name length constraint:** Overly long warehouse names currently hit `409`
  (`DATA_INTEGRITY_VIOLATION`) and surface as a form-level toast.

## Questions for future changes

- **Costing policy:** FIFO, weighted average, tax treatment, and treatment of
  reserved or damaged stock are not defined by the frontend contract. Confirm
  the backend policy before documenting a more specific financial calculation.
- **Units:** a name such as “100 g loose leaf” does not establish whether a
  quantity means grams or packs. The unit must match the quantity and valuation
  basis; pack conversion rules need an explicit domain contract.
- **Additional search and filters:** any filtered subtotal needs a distinct
  label and a clear scope across all matching pages.
- **Multiple currencies or retail valuation:** require explicit data contracts
  and visible labels before adding them to the UI.

## Evidence and implementation references

- The accepted UX decisions above come from the warehouse detail design review
  on 2026-10-28. They are product decisions, not results from usability testing.
- [Warehouse API documentation](https://ordero-service-production.up.railway.app/swagger-ui/index.html#/warehouse-controller/getWarehouse)
  defines the warehouse detail and stock response fields. Its schema was checked
  on 2026-10-28; it does not specify the costing policy.
- [Shopify inventory reports](https://help.shopify.com/en/manual/reports-and-analytics/shopify-reports/report-types/default-reports/inventory-reports)
  distinguish inventory cost from selling-price value. This supports the
  terminology distinction; Ordero does not inherit Shopify's calculation rules.
- [Warehouse detail implementation](../../apps/store/src/features/warehouses/detail/WarehouseDetail/)
  owns page composition, labels, and stock columns.
- [Inventory card tests](../../apps/store/src/features/warehouses/detail/WarehouseDetail/WarehouseDetailInventoryValue.test.tsx)
  cover formatting, currency, scope copy, zero, and fractional values.
- [Warehouse detail tests](../../apps/store/src/features/warehouses/detail/WarehouseDetail/WarehouseDetail.test.tsx)
  cover aggregate scope and independence from product-list failures.
- [Warehouse pagination browser test](../../apps/store/e2e/WarehouseStockPagination.spec.ts)
  checks the aggregate while navigating product pages.
- [Warehouse list switching tests](../../apps/store/src/features/warehouses/detail/WarehouseDetail/WarehouseDetailLists.test.tsx)
  cover selection, loading, empty/error states, supply fields, and pagination.
- [Transfers summary tests](../../apps/store/src/features/warehouses/detail/WarehouseDetail/WarehouseDetailTransfersSummary.test.tsx)
  cover actionable-status requests, status grouping, omitted directions,
  zero-count controls, selecting and clearing filters, and silent failure fallback.
- [Warehouse supplies browser test](../../apps/store/e2e/WarehouseSupplies.spec.ts)
  covers switching, pagination, reload, detail links, and browser history.
- [Warehouse supplies API](https://ordero-service-production.up.railway.app/swagger-ui/index.html#/warehouse-controller/getWarehouseStockSupplies)
  returns `PagedModelSupplyListDetailsResponse`; verified on 2026-10-28.
- [Shared DataTable documentation](../data-tables.md) describes the reusable
  header and pagination APIs.

## Keeping this specification current

Update this file with changes to metric meaning, labels, scope, currency, or
error behavior in the same PR as the implementation and relevant tests. Keep
accepted rules separate from unresolved questions. Link to shared component
and HTTP documentation for implementation conventions rather than copying
those conventions here.
