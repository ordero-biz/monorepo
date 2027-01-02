# Transfer Creation Business Rules and UX Decisions

Status: accepted behavior for the current implementation, with limitations
listed below. Updated: 2026-12-18.

A transfer moves stock from one warehouse (the **source**) to another warehouse
(the **destination**). The create-transfer page helps store operators prepare
that movement: choose both warehouses, then build the list of stock lines and
quantities to move.

This specification covers the `/warehouse/transfers/add` page, from choosing
the warehouses to creating the transfer. A saved Draft opens at
`/warehouse/transfers/{id}` in the same editor, including the source warehouse change
confirmation; rows restored from the draft show the Available amount the backend
returned for the saved draft. In transit transfers show the route and sent
quantities and let the receiver enter counts or reject the transfer. Rejected
transfers let the source warehouse count the products back in. Completed and
Returned transfers open read-only with the route, the dispatch and receive log,
and each entry's sent and received quantities with their difference.

## Terms

| Term | Meaning in this workflow |
| --- | --- |
| Source warehouse | The **From warehouse**. Products are picked from its current stock. |
| Destination warehouse | The **To warehouse** that will receive the products. It must differ from the source. |
| Stock line | One product variant held in the source warehouse (displayed with its unit of measurement). |
| Transfer entry | One table row: a stock line, the quantity to transfer, and an optional comment. |
| Available | The stock line's quantity in the source warehouse when loaded from the picker or restored from a saved draft. |
| Transfer value | The cost of the sent products (`totalPrice`), taken from the stock lots they were dispatched from. For a draft it is an estimate. |

## Entry points

- **Transfers list → Add transfer** opens `/warehouse/transfers/add` with an
  empty source.
- **Warehouse detail → Create transfer** opens the page with that warehouse as
  the source (`?sourceWarehouseId={id}`). The button is shown only for Active
  warehouses.
- Opening `/warehouse/transfers/add` without the parameter starts with an empty
  source.
- An invalid or non-positive `sourceWarehouseId` is ignored.

### Source warehouse from the URL

| Situation | Behavior |
| --- | --- |
| Active warehouse | Preselected as the source. |
| Draft warehouse | Opens the **Activate warehouse?** review. Activating selects it; Cancel leaves the source empty and returns focus to From warehouse. |
| Warehouse cannot be loaded | Shows a **Choose a source warehouse** notice and leaves the source empty for manual selection. |

The breadcrumb always shows **Transfers / New transfer**. Changing the source
in the form does not rewrite the URL.

## Transfer information

| Field | Rule |
| --- | --- |
| Name | Required, trimmed, at most 100 characters. |
| From warehouse | Required. Choosing a Draft warehouse opens the activation review before it can be selected. |
| To warehouse | Required. The source warehouse is disabled in its options; a destination equal to the source is rejected. Draft warehouses go through the same activation review. |
| Comment | Optional note for the receiving warehouse. |

Activating from the review is permanent and changes the shared warehouse
record, even if the transfer is abandoned. It follows the same principle as
[catalog entity activation](../product/catalog-lifecycle.md).

## Products to transfer

The **Products to transfer** table has the columns Product, Unit, Available,
Quantity to transfer, and Comment, plus a row actions menu with **Delete**.

### Picking stock lines

- The Product picker is disabled with **Select a source warehouse first** until
  a source is chosen.
- If a quantity is entered without a source, **Go to first product error**
  focuses **From warehouse**. After selecting a source, the same button
  focuses the product picker even if other header fields are invalid.
- Options are the source warehouse's stock lines in the backend's default order.
  Lines with zero or negative quantity are not offered.
- Each option shows the product name, SKU, and "{available} {unit} in stock".
- A stock line already used in another row is disabled, so one stock line
  appears at most once per transfer.
- The picker and draft conflict resolution use the same [stock key](../../apps/store/src/lib/domain/warehouses/stockSelection.ts).
  When keeping local rows, refresh Available only for the same source,
  product variant and unit with a known saved quantity.
- Picking a line fills **Unit** and **Available**. They are read-only.

### Quantity

- The quantity is a number greater than 0 and at most Available.
- The input's **Use all available** icon button sets the quantity to Available.
  It appears when a row has a known positive Available amount (picked or
  restored from a draft) and is disabled when the quantity already equals
  Available.
- There is no bulk "fill all" action. Row selection is used only for deletion.

### Rows

- Above 30 rows, Create and Update use [row virtualization](../data-tables.md#row-virtualization).
  Selection, stock availability checks and submission still cover the full table.
  A failed submission reveals the first invalid row. Browser Find and screen
  readers can only inspect mounted rows. The full-table toggle is hidden.

- The table always has at least one row. A fully empty row is a placeholder and
  is ignored by validation.
- **+ Add another product** adds a row. It is disabled while the last row has
  no stock line, so empty rows do not pile up.
- Selected rows can be deleted from the bulk action bar. Deleting every row
  leaves one empty placeholder.

### Changing the source warehouse

Entries are lines of the source warehouse's stock, so they cannot survive a
source change.

| Situation | Behavior |
| --- | --- |
| No row has a stock line | The source changes immediately. |
| At least one stock line is picked | The **Change source warehouse?** modal opens. Confirming changes the source and replaces all rows with one empty row. Cancel or Escape keeps both. |
| Source is cleared | Same as above, worded as **Clear source warehouse?**. |

The modal does not state how many products will be removed; it says that the
products will be removed from this transfer.

## Selection and error recovery

Selecting rows replaces the save controls with the selected count,
**Clear selection** and **Delete**. Deleting rows keeps errors attached to
the surviving products. Confirming a source change clears the old product
errors along with the rows.

After an invalid save or start attempt, the editor focuses the first
invalid header field or product input. Select **Go to first product error**
in the bottom bar to return to the first rejected product. Messages that
apply to a whole row or list also appear in the bar.

A row added after a failed attempt shows its required quantity error when
you leave that input or submit again. Changing the stock line checks the
existing quantity against the new availability. It clears a previous
quantity rejection for the old product or unit and keeps unrelated errors.

## Saving

The bottom bar offers two actions while no rows are selected:

| Action | Result |
| --- | --- |
| **Save draft** | Creates the transfer with status Draft. Stock does not move. |
| **Transfer** | Opens the **Start transfer** confirmation. **Start transfer** validates the form and creates the transfer with status In Transit; Cancel keeps the form unchanged. |

Both actions send `POST /api/v1/warehouse-transfers` with the warehouses, the
trimmed name, the comment when not empty, and the non-empty rows
(`productVariantId`, `quantity`, and the row comment when not empty).

- Both actions run the same validation when the form is submitted: right away
  for **Save draft**, after **Start transfer** for **Transfer**. Buttons stay
  enabled; invalid fields show their errors after the attempt, and nothing is
  sent.
- **Transfer** requires at least one product. Without one, **Start transfer**
  shows **Add at least one product before transferring.** and sends nothing. A
  draft may be saved without products.
- The confirmation states that the transfer will be marked as "In transit" and
  that its products will be unavailable for stock operations (such as selling,
  moving, or counting) until the transfer is completed.
- While a request is pending, the form is disabled and the pressed action
  shows **Saving...** or **Transferring...**.
- On success, a toast confirms the result (**Transfer draft created.** or
  **Transfer started. Products are in transit.**), and the transfers list is
  refreshed. A draft opens its transfer detail page; after **Transfer** the page
  returns to the source warehouse detail, and the stock and warehouse details of
  both warehouses are also refreshed.
- On failure, the service message is shown in a toast and field errors are
  attached to their fields. Row errors are matched to the row that was
  submitted, even if rows were removed or reordered since; errors for rows that
  no longer exist are dropped.

## Editing a saved draft and background refresh

Opening `/warehouse/transfers/{id}` for a Draft loads the same transfer editor
with `PATCH /api/v1/warehouse-transfers/{id}` and optimistic concurrency
(`expectedVersion`), showing **Created** (`createdAt` · `createdBy`) and
**Updated** (`updatedAt` · `updatedBy`) in a divided footer row of
**Transfer information**. **In transit** transfers show the route and an entries
table with editable received quantities. Enter a count for each entry or use
**Match all sent** to replace every count with its sent quantity. Enter zero
when none arrived. An empty count still needs a decision. **Receive** and
**Receive return** focus the first invalid count and show a shortcut in the
action bar to return to the first remaining error.

A background refresh keeps each count with its transfer entry ID, even if the
server returns products in a different order. Added products and replacements
need a new count. Removed lines drop out of validation. A change to products,
units or sent quantities closes an open review so the receiver can check the
updated differences. Reordering alone keeps the review open.

Above 30 products, both receiving flows [virtualize the table](../data-tables.md#current-usage).
Scrolling preserves counts. Matching, validation and discrepancy review include
every product, even when its input is unmounted. Browser Find and screen readers
can only inspect mounted rows.

**Receive**
opens confirmation when the counts match. When they differ, review losses and
surpluses and confirm a unit price for each surplus. Losses are
[valued by the backend](#loss-valuation-on-receipt), and surplus prices are
[suggested](#surplus-price-suggestion-on-receipt). Cancel to return to the
counts. On failure the entered counts are retained so the receiver can retry;
if the service returns a conflict (`409`), the transfer detail refreshes
automatically so the page reflects whether it was already received or rejected
elsewhere. Successful receipt adds stock and opens the **Completed** detail. A
background refresh also opens this detail if someone else received the transfer.

**Completed** transfers show the transfer header, the route card with the
**Received** log entry (`completedAt` · `completedBy`), and a read-only table with
**Sent** (`quantity`), **Received** (`receivedQuantity`, "-" when missing) and
**Difference** (received minus sent). The route badge counts each SKU once
even when it appears on multiple lines in different units.

**Returned** transfers show the same read-only table. Their route card points
back to the source warehouse and adds the **Rejected** and **Returned**
(`completedAt` · `completedBy`) log entries, the rejection reason and comment.
**Received** holds the quantities counted at the source warehouse.

Any unrecognized status shows the transfer header with **Details for this
transfer status are not available yet.** instead of the draft editor.

### Transfer value

The detail page shows the transfer's `totalPrice` in USD, in the header of its
first card. The backend calculates it at cost, taking the oldest source
warehouse lots first (FIFO).

| Status | Card and label | Meaning |
| --- | --- | --- |
| Draft | **Transfer information**, **Estimated value · at cost** | Estimate from the current source stock. It can change until the transfer starts. |
| In transit, Rejected, Completed, Returned | **Transfer route & details**, **Transfer value · at cost** | Cost of the sent products, fixed when the transfer starts. Received quantities, losses and surpluses do not change it. |

- The estimate describes the saved draft. Unsaved edits do not change it;
  **Save draft** replaces it with the value from the response.
- A refresh of the same draft version updates the estimate and keeps unsaved
  edits. When a newer version is waiting for review, the estimate stays with the
  version being edited.
- "-" means that the backend returned no finite value (`null` or omitted), for
  example for a draft without products. The create page does not show the value,
  because the backend estimates only saved drafts.

### Rejecting a transfer

**Reject** in the bottom bar of an In transit transfer opens the
**Reject transfer {name}?** confirmation. It sends
`POST /api/v1/warehouse-transfers/{id}/reject`.

| Field | Rule |
| --- | --- |
| Reason | Optional, one of a fixed list (with **No reason** to clear a previous choice). Its text is sent as `rejectionReason` (the service accepts up to 255 characters). |
| Comment | Optional, trimmed (`rejectionComment`). |

Empty fields are not sent. Entered received quantities are not saved. Rejection
cannot be undone: the products are not added to the destination stock, and they
stay out of the source stock until they are received back there. While the
request is in progress, the dialog stays open and cannot be dismissed.

On success, a toast shows **Transfer was rejected.**, the rejected detail opens,
and the transfers list and both warehouses are refreshed. On failure, the service
message is shown in a toast and the dialog keeps the entered values. If the
service returns a conflict (`409`), the transfer detail refreshes automatically
so the page reflects whether it was already received or rejected elsewhere.

### Receiving a rejected transfer back

A **Rejected** transfer (labeled **Returning** with a pulsing red indicator in
status badges while the return is in progress) opens in the same view as an In
transit one, but its products are received back at the source warehouse. The
header shows the elapsed returning duration from `rejectedAt` (for example,
`< 1h returning` or `6 days returning`). A notice explains that the products
are locked until received back, and the route card points to the source
warehouse (**Awaiting return**) and adds the **Rejected** log entry
(`rejectedAt` · `rejectedBy`), **Rejection reason** and **Rejection comment**
("-" when missing).

Counts start empty, even if quantities were entered before the rejection.
**Match all sent** and the count rules work as for an In transit transfer.
**Receive return** opens a confirmation when the counts match, and the
discrepancy dialog when they differ. Both send
`POST /api/v1/warehouse-transfers/{id}/receive-return` with the same body as
`/accept`. **Reject** is not offered. The discrepancy dialog shows the same loss
values and suggested surplus prices as on receipt.

On success, a toast shows **Return received. Products were added back to
stock.**, the transfer opens as **Returned**, and the transfers list and both
warehouses are refreshed. Losses and surpluses are posted to the source
warehouse. On failure, the service message is shown in a toast and the entered
counts are kept. If the service returns a conflict (`409`), the transfer detail
refreshes automatically so the page reflects whether the return was already
received elsewhere.

### Deleting a draft

- **Deleting a draft:** the header actions menu offers **Delete transfer** only
  while the transfer is a Draft. Confirming sends
  `DELETE /api/v1/warehouse-transfers/{id}`, removes the cached transfer detail,
  refreshes the transfers list, shows **Transfer was deleted.**, and navigates to
  `/warehouse/transfers`.

### Loss valuation on receipt

When the counts contain a shortage, the discrepancy dialog requests
`POST /api/v1/warehouse-transfers/{id}/acceptance-preview/losses` with the
entries received short. The request only calculates values; it saves nothing.

Received units fill the dispatched lots in dispatch order, so the missing units
come from the last lots. For example, 5 units at $10 and 5 units at $12 were
sent and 7 were received: the loss is 3 × $12 = $36.

| Situation | **Unit price** and **Amount** in the Shortage table |
| --- | --- |
| Preview is loading | Placeholders. |
| All missing units have one cost | That cost and the total loss. |
| Missing units have different costs | One "{quantity} × {cost}" line per cost and the total loss. |
| Preview fails | "-" in both columns. Receiving stays available. |

If both columns stay "-", check the response of the preview request, then cancel
and select **Receive** again to repeat it.

### Surplus price suggestion on receipt

When the counts contain a surplus, the discrepancy dialog requests
`POST /api/v1/warehouse-transfers/{id}/acceptance-preview/surpluses` with the
entries received over the sent quantity. The request saves nothing.

The suggested price is the unit cost of the latest supply or surplus of the same
product variant in the same unit, in any warehouse. It can differ from the cost
of the units in this transfer. The confirmed price is sent as `surplusUnitCost`
and becomes the cost of the surplus stock.

| Situation | **Unit price** and **Amount** in the Surplus table |
| --- | --- |
| Suggestion is loading | Placeholders. **Receive and create act** is disabled. |
| Price is suggested | The price is filled in and can be changed. Amount follows it. |
| No earlier cost exists, or the request fails | The price is empty and required. Receiving stays available. |

If a price is unexpectedly empty, check the response of the suggestion request.
The receiver can enter the price manually. Zero is valid. A missing or negative
price blocks confirmation. After an invalid submission, the dialog focuses and
scrolls to the first invalid price. **Go to first price error** returns to the
first remaining error as prices are corrected.

Receive Transfer and Receive Return share the same
[discrepancy dialog](../../apps/store/src/features/transfers/detail/TransferInProgressDetail/ReceiveDiscrepancyDialog/).
Surplus prices use one [editable collection](../forms.md#large-editable-collections)
keyed by transfer entry ID. An edit validates that price and updates its amount.
Confirmation validates every surplus. Shortages remain read-only. Each table independently
uses [row virtualization](../data-tables.md#row-virtualization) above 30 rows.
Both share the dialog scroll area. When a price is missing, the error summary
mounts and focuses the first invalid input, even if it was outside the visible
range. Scrolling it away preserves its corrected value and calculated amount.

The parent form owns both previews so scrolling and focus changes do not
rebuild query keys or scan suggestions. Preview prices are matched by entry
ID, regardless of response order. Suggestions
can refresh until the first price edit or blur. Tabbing out of a price without
changing it also preserves all reviewed prices on subsequent preview refreshes.
A failed receipt keeps edits in the open dialog.
Cancel and reopen to start a fresh review of the current counts.

### Background refresh

When the saved transfer changes in the background (for example, on window focus):

- **Pristine draft:** automatically adopts the latest saved version, including
  switching to the in-transit detail if the transfer was started elsewhere.
- **Dirty draft when started elsewhere:** opens the **Transfer started** notice,
  preserves unsaved edits on the page, and disables **Save draft**,
  **Transfer**, and **Delete transfer**.
- **Dirty draft with saved draft changes:** opens the **Transfer changed**
  notice (**Review updates** / **Keep editing**) and shows **Review updates** in
  the bottom action bar until the latest version is reviewed and applied.
- **Merging product rows:** if the source warehouse did not change and only new
  local rows were added on top of the baseline rows, those local rows (including
  unfinished rows) are appended after the latest saved rows. Competing edits to
  existing rows require choosing one complete product list.
- **Coupled source warehouse and products:** because transfer entries belong to
  the source warehouse's stock, if local and saved versions end up with
  different source warehouses while products are present and both sides changed
  either the source warehouse or products, the conflict review resolves the
  source warehouse and product list together as one choice.
- **Stock details of kept rows:** rows that stay on the page take Available of
  the same stock line from the latest version.

## Validation

| Field | Message |
| --- | --- |
| Name | Name is required / Name must be 100 characters or less |
| From warehouse | Select a source warehouse |
| To warehouse | Select a destination warehouse / Destination must differ from the source warehouse |
| Product (non-empty row) | Select a product |
| Quantity (non-empty row) | Quantity is required / Quantity must be greater than 0 / Only {available} available |

Errors appear after the field is blurred or after a submit attempt, following
the shared [form conventions](../forms.md).

## UX decisions and rationale

| Decision | Rationale |
| --- | --- |
| Pick stock lines from the source warehouse instead of the product catalog. | Only stock that exists in the source can be moved, and the line carries its unit and Available amount. |
| Hide zero-stock lines in the picker. | They cannot be transferred and would only add noise. |
| Disable duplicate stock lines instead of merging rows. | One row per stock line keeps the Available limit unambiguous. |
| Ask before a source change removes picked products. | The change is destructive and easy to trigger by accident in a combobox. |
| Put the "use all available" action inside the quantity input. | Filling the maximum is a per-row decision; a bulk action through checkboxes was harder to discover and mixed selection with editing. |
| Keep the Quantity column narrow (160px). | The value is short; the extra width is more useful for the product name. |
| Show the summary only for complete rows. | Invalid or partial rows would make the totals misleading. |
| Confirm before **Transfer** but not before **Save draft**. | Products in transit are unavailable for stock operations; a draft does not affect stock. |
| Keep receiving available when the loss preview fails. | The preview is informational; the receive request does not include loss values. |
| Fill in the suggested surplus price instead of only showing it. | It saves typing for each row; the table caption asks the receiver to check the price. |
| Wait for the suggestion before the surplus price can be edited. | A late suggestion must not replace a typed price. |
| Show the product in the discrepancy dialog without an image or copy button. | The dialog is narrow, and the space keeps the SKU on one line. |
| Keep the rejection reason and comment optional. | The service does not require them, and the transfer can be rejected without an explanation. |
| Offer rejection reasons as a fixed list. | The same wording is easier to compare between transfers; details go to the comment. |
| Point the route arrow back for a rejected transfer. | The products return to the source warehouse, where they must be received. |
| Receive a return in the In transit view instead of a separate screen. | The source warehouse does the same work: it counts the products and reviews differences. |
| Show a returned transfer in the Completed view. | Both are closed and show the same quantities; the route and log tell them apart. |
| Clear the entered counts after a rejection. | They were counted at the destination; the source warehouse counts the products again. |
| Show the value in the header of an existing card instead of a separate card as on Warehouse detail. | A separate card took too much space on the transfer page. |
| Allow drafts without products. | A draft records the plan before its contents are known. |

## Limitations and future decisions

- **Transfer detail** allows full editing for Drafts and count entry for
  In transit and Rejected transfers. Completed and Returned transfers show
  quantity differences. The posted surplus and loss records are planned for a
  future update.
  Starting a transfer from the create page returns to the source warehouse.
- **Transfers list** (`/warehouse/transfers`) has no status filter yet.
- **Available is a snapshot.** It changes only when the saved draft is loaded or
  refreshed; the backend must make the final stock check when saving.
- **The create response has no Available amounts for drafts.** The draft page
  loads them with its own detail request instead of reusing that response.
- **A draft estimate can be incomplete.** The backend leaves out entries whose
  quantity exceeds the source stock, and the page does not mark such a total.
- **The transfers list does not show the value.** The backend does not estimate
  drafts in the list response.
- **Stock picker search and sorting** are not available; options use the
  backend's default order.
- **Loss origin is not shown.** The preview also returns the supply or surplus
  that each missing lot came from; the dialog does not display it.
- **Mixed units in the summary** are summed as plain numbers. A per-unit
  breakdown would need an explicit product decision.
- **Mobile layout:** the table scrolls horizontally on narrow screens; a
  dedicated mobile layout is not designed.

## Evidence and implementation references

These decisions come from the transfer design discussions and the
implementation inspected on 2026-11-17. They are product decisions, not
findings from usability testing.

- [Create transfer implementation](../../apps/store/src/features/transfers/add/CreateTransfer/)
  owns the create page and source change flow; [Update transfer](../../apps/store/src/features/transfers/detail/UpdateTransfer/)
  owns draft editing, conflict resolution, and the detail header; [In-progress transfer detail](../../apps/store/src/features/transfers/detail/TransferInProgressDetail/)
  owns receiving, receiving a return, and discrepancy review; [Completed transfer detail](../../apps/store/src/features/transfers/detail/TransferCompletedDetail/)
  owns the read-only view after receipt or return; [Reject transfer](../../apps/store/src/features/transfers/detail/RejectTransfer/)
  owns the rejection form, with [tests](../../apps/store/src/features/transfers/detail/RejectTransfer/RejectTransferDialog.test.tsx);
  [Delete transfer](../../apps/store/src/features/transfers/detail/DeleteTransfer/)
  owns draft deletion confirmation and cache cleanup; the [shared editor](../../apps/store/src/features/transfers/shared/TransferEditorForm/)
  owns transfer information and the entries table;
  [Transfer value](../../apps/store/src/features/transfers/shared/TransferValue/)
  is shared by the editor and the route card.
- [Draft tests](../../apps/store/src/features/transfers/detail/UpdateTransfer/UpdateTransfer.test.tsx)
  and [completed detail tests](../../apps/store/src/features/transfers/detail/TransferCompletedDetail/TransferCompletedDetail.test.tsx)
  cover the estimate after saving and refreshing, and the value in both Store
  locales.
- [Transfer merge rules](../../apps/store/src/features/transfers/detail/UpdateTransfer/utils/mergeTransferChanges.ts)
  and [merge tests](../../apps/store/src/features/transfers/detail/UpdateTransfer/utils/mergeTransferChanges.test.ts)
  cover 3-way field merging, local row additions, coupled source-warehouse +
  product list conflicts, and refreshed stock details of kept rows.
- [Preview entry mapping](../../apps/store/src/features/transfers/detail/TransferInProgressDetail/ReceiveDiscrepancyDialog/utils/getPreviewEntries.ts),
  [loss preview mapping](../../apps/store/src/features/transfers/detail/TransferInProgressDetail/ReceiveDiscrepancyDialog/utils/lossPreview.ts),
  and [receiving tests](../../apps/store/src/features/transfers/detail/TransferInProgressDetail/TransferInProgressDetail.test.tsx)
  cover the preview requests, loss prices, suggested surplus prices, and failed
  previews.
- [Product error recovery](../../apps/store/e2e/TransferEntryRecovery.spec.ts)
  checks that an invalid product above the viewport receives focus.
- [Validation rules](../../apps/store/src/features/transfers/shared/TransferEditorForm/validations.ts)
  and [validation tests](../../apps/store/src/features/transfers/shared/TransferEditorForm/validations.test.ts)
  cover required fields, destination rules, and quantity limits.
- [Page tests](../../apps/store/src/features/transfers/add/CreateTransfer/CreateTransfer.test.tsx)
  and [detail tests](../../apps/store/src/features/transfers/detail/TransferDetail/TransferDetail.test.tsx)
  cover the URL source, loading and failure states, draft review, background
  refresh, and conflict resolution.
- [Form and entries tests](../../apps/store/src/features/transfers/add/CreateTransfer/CreateTransferForm.test.tsx)
  cover the stock picker, quantity limits, duplicates, the source change modal,
  the use-all-available action, row deletion, saving a draft, starting a
  transfer, and service errors.
- [Create request payload](../../apps/store/src/features/transfers/add/CreateTransfer/utils/getCreateData.ts),
  [update request payload](../../apps/store/src/features/transfers/detail/UpdateTransfer/utils/getUpdateChanges.ts),
  and [service error mapping](../../apps/store/src/features/transfers/shared/TransferEditorForm/utils/entryCollection.ts),
  with their tests, define what is sent and where returned errors appear.
- [Create transfer browser test](../../apps/store/e2e/CreateTransfer.spec.ts)
  and [Transfer refresh browser test](../../apps/store/e2e/TransferRefresh.spec.ts)
  cover the warehouse detail entry point, unavailable sources, draft
  activation, background refresh, external start locking, and conflict
  resolution.
- [Warehouse detail](warehouse-detail.md) describes the page that launches
  this workflow.
- [Shared DataTable documentation](../data-tables.md) and
  [form conventions](../forms.md) describe reusable implementation contracts.

## Keeping this specification current

Update this document with changes to warehouse rules, stock picking, quantity
validation, the source change flow, or saving in the same change as the
implementation and relevant tests. Keep accepted behavior separate from future
decisions.
