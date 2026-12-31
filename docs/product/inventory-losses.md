# Inventory losses

## Losses list

In Store, open **Warehouse → Losses** to review saved inventory losses at
`/warehouse/losses`. Each row shows the loss number, warehouse, status, loss
value, and creation date. Select **Add loss** to open the loss editor.
Select a loss number to open its detail page.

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

## Create a loss

1. From **Warehouse → Losses**, select **Add loss**.
2. Select the warehouse whose stock will be written off and enter a loss number.
   You can also add a comment for the loss.
3. Select a product from the chosen warehouse's available stock and enter a
   quantity greater than zero and within the amount shown in **Available**.
   Each row uses the unit shown for that stock line. Add a row comment if
   needed, or select **+ Add another product** to record another stock line.

If you change or clear the warehouse after selecting products, the editor asks
for confirmation because those stock lines belong to the original warehouse.
Confirm to remove all product rows and start with an empty row. Select
**Cancel** to keep the original warehouse and rows.

### Working with long product lists

Create and edit use the same product table. Above 30 rows, including the
empty row, the editor renders a window of rows as you scroll. Browser Find
and screen readers can miss products outside that window. Scroll or use Tab
and Shift+Tab to move through the rows. Your edits and selections stay with
each product. **Select all loss entries** includes offscreen rows. Check the
selected count before deleting.

### Save or finalize

- **Save draft** saves the loss as **Draft**. A warehouse and loss number are
  enough to save a draft. Any partially filled product row must be completed
  or removed.
- **Finalize loss** requires at least one valid product row. Confirming creates
  a **Completed** loss, deducts the listed quantities from warehouse stock, and
  calculates the loss value from inventory lots. Finalization is irreversible
  and locks the loss against editing.

After either action succeeds, Store opens the saved loss's detail page. If a save
fails, Store keeps your entries and shows an error. Correct any highlighted
fields and retry. The editor focuses the first invalid header field or product
input. Use **Go to first product error** in the bottom bar to return to a
rejected product, even if you have scrolled away. New rows added after an
attempt show quantity errors when you leave the quantity input or submit again.

For a stock error, check the warehouse's current stock before retrying.
Changing the product or unit clears the previous stock line's quantity error
and checks the same quantity against the new availability. Unrelated field
errors remain.

- [Creation workflow](../../apps/store/src/features/losses/add/CreateLoss/CreateLoss.tsx) and [behavior tests](../../apps/store/src/features/losses/add/CreateLoss/CreateLoss.test.tsx)
- [Long-list keyboard, validation and draft refresh tests](../../apps/store/e2e/LossVirtual.spec.ts)

## Loss detail

Open a loss from **Warehouse → Losses** or after saving or finalizing a loss to
view it at `/warehouse/losses/[id]`. Drafts open in the loss editor. Completed
losses open in a read-only view.

### Edit a draft

Update the warehouse, loss number, comment, or products, then select
**Save draft** to keep editing later. To deduct the listed quantities from stock
and lock the loss, select **Finalize loss** and confirm.

If a newer draft loads while you have unsaved edits, select **Review updates**.
The review shows what changed and asks you to choose between your edits and the
saved values where they conflict. When a conflict spans warehouses and their
product lists, each option names the warehouse and keeps its list together.
**Apply changes** updates the editor. Select **Save draft** to save the result.

If someone finalizes the loss while you are editing, Store preserves your edits
on the page for inspection and disables saving and finalizing.

### Delete a draft

1. Open a **Draft** loss from **Warehouse → Losses**.
2. Open the **Actions for [loss number]** menu in the detail header and select
   **Delete loss**.
3. Check the loss number in the confirmation dialog and select **Delete**.
   Select **Close** to keep the draft.

Delete is available only for drafts and is disabled while **Save draft** or
**Finalize loss** is running. The confirmation blocks saving and finalizing
while it is open. During deletion it shows **Deleting...** and stays open if
you press Escape or click outside the dialog.

On success, Store shows **Loss was deleted.** and returns to **Losses**. Browser
Back skips the deleted detail page. Store removes the cached detail and marks
the cached loss lists for refresh. If deletion fails, Store shows the error and
keeps the confirmation open so you can retry or close it and continue editing.

- [Delete dialog](../../apps/store/src/features/losses/detail/DeleteLoss/DeleteLossDialog.tsx) and [behavior tests](../../apps/store/src/features/losses/detail/DeleteLoss/DeleteLossDialog.test.tsx)

### Completed loss fields and totals

- The page header displays the loss number, its status chip (**Draft** or
  **Completed**), and breadcrumbs back to **Losses**.
- **Loss information** displays **Warehouse**, **Source**, **Created**,
  **Completed**, and **Comment** (`-` when empty). The loss number appears only
  in the page header.
- **Created** and **Completed** show the date and time with the user, such as
  `Dec 5, 2026, 10:00 AM · owner@example.test`, formatted like the transfer
  detail log.
- **Source** shows **Manual** when `warehouseTransfer` is `null` or omitted.
  For a loss posted by a transfer acceptance (`type: FROM_TRANSFER`), it links
  to `/warehouse/transfers/{warehouseTransfer.id}` in a new tab
  (`target="_blank"`, `rel="noopener noreferrer"`), shows
  `Transfer {transferNumber}` (or `Transfer` when `transferNumber` is empty)
  as the link text, and reveals an external-link icon on hover/focus (with
  screen-reader text `(opens in a new tab)`).
- **Loss entries** lists each entry's **Product** (name and SKU), **Barcode**
  (with a copy action), localized **Quantity** with its unit, **Total**, and
  **Comment** (`-` when empty), along with a **Total** footer row. If a loss
  has no entries, the table shows **No products in this loss.**
- Entry totals and the footer total are displayed in USD, including `$0.00`.

### Loading, recovery, and implementation

The route prefetches `GET /api/v1/inventory-losses/{id}` with the same query
key used by the browser and refreshes on window focus. During an initial client
load without prefetched data, Store shows **Loading loss...**. If the request
fails without cached data, Store shows **We couldn't load this loss right
now.** with **Retry** to request the loss again.

- [Route](../../apps/store/src/app/(protected)/warehouse/losses/[id]/page.tsx) and [prefetch tests](../../apps/store/src/app/(protected)/warehouse/losses/[id]/page.test.tsx)
- [Detail container](../../apps/store/src/features/losses/detail/LossDetail/LossDetail.tsx) and [behavior tests](../../apps/store/src/features/losses/detail/LossDetail/LossDetail.test.tsx)
- [Draft editor](../../apps/store/src/features/losses/detail/UpdateLoss/UpdateLoss.tsx) and [behavior tests](../../apps/store/src/features/losses/detail/UpdateLoss/UpdateLoss.test.tsx)
- [Read-only view](../../apps/store/src/features/losses/detail/LossReadOnly/LossReadOnly.tsx) and [behavior tests](../../apps/store/src/features/losses/detail/LossReadOnly/LossReadOnly.test.tsx)
