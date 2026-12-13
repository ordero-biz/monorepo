# Inventory losses

## Losses list

In Store, open **Warehouse → Losses** to review saved inventory losses at
`/warehouse/losses`. Each row shows the loss number, warehouse, status, loss
value, and creation date. This screen is read-only.

### Status and loss value

- **Draft** shows a dash in **Loss value**. The backend calculates the value
  from inventory lots when the loss is completed.
- **Completed** shows the backend's `totalPrice` formatted in USD, including
  when the value is zero.

**Created at** displays the UTC calendar date from `createdAt`.

### Paging, sorting, and recovery

The list loads one page at a time and defaults to 10 rows. Page and page size
are stored in the URL. Changing the page size returns the user to page 1.

The **Loss value** and **Created at** headers sort the rows on the current page.
On a multi-page list, the highest value or newest loss can still be on another
page. Header clicks leave the URL and backend request unchanged.

The table area shows **Loading losses...** during the initial client request
if prefetched data is unavailable. A successful response with no rows shows
**No losses found.** If the request fails, the error panel offers **Retry** to
request the current page again.

### Data and implementation

The page prefetches `GET /api/v1/inventory-losses` with the same query key and
pagination input used by the browser. The browser calls the endpoint through
Store's same-origin backend proxy. URL page numbers start at 1, and requests
convert them to the backend's zero-based index. The table uses the backend's
total record count for pagination.

- [Route](../../apps/store/src/app/(protected)/warehouse/losses/page.tsx) and [prefetch tests](../../apps/store/src/app/(protected)/warehouse/losses/page.test.tsx)
- [List component](../../apps/store/src/features/losses/list/LossesList/LossesList.tsx) and [behavior tests](../../apps/store/src/features/losses/list/LossesList/LossesList.test.tsx)
- [Column definitions and value display](../../apps/store/src/features/losses/list/LossesList/columns.tsx)
- [Shared table sorting and pagination instructions](../data-tables.md#sorting-and-pagination)
