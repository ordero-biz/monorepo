# Product Generation Business Rules and UX Decisions

Status: accepted behavior for the current incremental redesign, with limitations
listed below. Updated: 2026-12-17.

Product creation helps store operators prepare **one product with one or more
variants**. It separates choosing shared details and variant combinations from
reviewing the generated variants and entering their identifiers.

Select **Add product** on the Products list to open the creation workflow at
`/products/add`.

## Product, variant, and attribute value

| Term | Meaning in this workflow |
| --- | --- |
| Product | The shared record with a name, category, description, status, and collection of variants. Internal Store types/query keys still call this a product group (`ProductGroup`, `productGroupsQueryKeys`), while the API exposes it as `ProductResponse` on `/api/v1/products`. |
| Product variant | An individual entry with its own name, SKU, barcode, status, description, and selected attribute value IDs. |
| Attribute | A dimension such as Origin or Grind. |
| Attribute value | A choice such as Brazil or Whole bean. Its catalog status is separate from the generated variant's status. |
| Generation | Preparing editable variant records in the browser. It does not save a product. |
| Creation | Submitting the product and all its variants to the service. |

Both generation modes create one product. **Multiple variants** never means
multiple independent products. A variant count describes the planned output;
it does not establish that required fields are complete or that anything is saved.

## Two-step flow

### 1. Product setup

1. Enter the product name (full width on the first row), then select a
   category and default **Unit of measurement** side by side on the second row.
   All three are required. Below them, the optional Description has a taller,
   non-resizable textarea beside **Status after creation** (Draft by default).
   The fields stack on narrower screens.
2. Choose **Single variant** or **Multiple variants**. The form defaults to
   **Single variant**.
3. Use **Add attribute** to select an attribute, then choose its values. Single
   mode permits one value per attribute, so choosing another value replaces it.
   Multiple mode permits several values per attribute. Already added attributes
   cannot be added again. Removing an attribute also removes its value selections.
4. Review the live **Variant summary**. It explains the count and that all variants
   belong to one product.
5. Press **Review variants**. Invalid setup stays on step 1 with field errors.
   Valid setup generates the variants locally and moves to **Review & create**.

Changing the mode does not clear existing selections. If an attribute has several
values when the user switches to single mode, all of them stay visible and an error
appears immediately under that attribute only. The user removes the extra values or chooses multiple
mode again; until then **Review variants** does not continue. Adding an attribute focuses its values control and scrolls
the **Add attribute** button into view after the new row renders. Adding
or removing attributes is announced to assistive technology. Cancelling the add
control leaves existing selections intact.

### 2. Review & create

1. Review the labelled **Product details** summary.
2. If needed, use **Edit details**, then **Apply changes** or **Cancel**.
3. Enter each variant's name, SKU, barcode, unit of measurement, and status
   directly in the table. Every generated variant starts with the unit chosen
   in step 1 and can be overridden individually.
4. Use **Show details** for attributes and description. The image area is currently
   a placeholder, not an upload flow.
5. Press **Create product**. The complete product configuration is validated,
   including variants that have not yet been rendered on screen.
6. On success, show a creation notification, reset the form, refresh product and
   variant lists, and navigate to the products list.

There is currently no in-flow Back or regenerate action. Step 2 supports editing
the generated records, not rebuilding the combination set. Form values are held
in memory; there is no saved setup draft or reload recovery.

## Generation rules

| Rule | Single variant | Multiple variants |
| --- | --- | --- |
| Output | Exactly one variant. | One variant for every combination of selected values. |
| Attributes required | No. | At least one attribute and at least one selected value overall. |
| Multiple values of one attribute | Not allowed. Setup shows a field error and blocks review. | Produce separate combinations. |
| Attribute with no selected values | Contributes nothing to the variant. | Omitted from the combination calculation; it does not make the count zero. |
| No selected values anywhere | One variant with no attribute values. | Cannot continue. |
| Limit | One variant. | Up to 500 generated variants. |

For example, a product named **Coffee** with Origin values **Brazil**, **Ethiopia**
and Grind values **Whole bean**, **Filter** produces:

- In single mode: not allowed. One Origin value and one Grind value, such as
  Brazil and Whole bean, produce one variant with both.
- In multiple mode: four variants — Brazil / Whole bean, Brazil / Filter,
  Ethiopia / Whole bean, and Ethiopia / Filter.

Multiple mode uses a Cartesian product of non-empty value selections. It can
produce just one variant when only one combination is selected. An unselected
attribute does not require a value merely because it was added to setup.

At more than 500 combinations, the summary displays **More than 500 variants**
and asks the user to select fewer values. **Review variants** is disabled. The
generation validator also enforces the limit; exactly 500 is allowed.

Names begin with the trimmed product name followed by selected value names,
separated by spaces. Attribute order follows setup order; values follow their
order in the attribute's available values, rather than selection-click order.
For example: **Coffee Brazil Whole bean**. Names remain editable in review.

## Defaults and data ownership

| Field | Generated/default value | Behavior after generation |
| --- | --- | --- |
| Product name and category | Copied from setup. | Edited through the shared details editor. |
| Product description | Copied from setup. | Independent of each generated variant's description. |
| Product status | Copied from setup; defaults to Draft. | Can be changed in the shared details editor. |
| Variant name | Product name plus selected value names. | Editable directly; not regenerated when shared details or attributes change. |
| Variant description | Copy of the setup description. | Edited independently in expanded details. |
| Variant SKU and barcode | Empty strings. | User must fill both before creation. |
| Variant unit of measurement | Copy of the setup unit. | Editable per variant in the table (`Unit *`). Not part of the shared details editor because the backend product record has no unit field. |
| Variant status | Draft. | Active is available only under an Active product. Applying Draft to the product explicitly confirms changing its Active variants to Draft. |
| Variant attributes | Selected value IDs for that variant. | Can be changed independently of other variants. |
| Images | No stored value. | Current image controls are visual placeholders and are absent from the submission payload. |

Shared details are a starting point for generation, not a continuing inheritance
relationship. Applying a new product name or description must not overwrite
variant edits. No automatic name update occurs after editing variant attributes.

### Product and variant status dependency

Draft is for saving a product for further editing without using it in supplies
or sales. Active allows its Active variants to be supplied and sold; Draft variants remain unavailable
and can be activated later. Explain this purpose before the dependency rules.

A Draft product can contain only Draft variants. An Active product can contain
Draft variants, Active variants, or a mix; all-Draft variants are also allowed.
Both statuses remain unsaved choices until **Create product**. Changing these
choices does not use the permanent catalog activation dialog.

Product status is selected in step 1 and carried into review. Generated variants
remain Draft even when the product is Active; individual variant statuses are
chosen in step 2. The setup Active option explains this next step.

The review editor radio descriptions explain the purpose and relationship:

- **Draft:** “Save for further editing. The product cannot be supplied or sold,
  and all variants must remain Draft.”
- **Active:** “Allow active variants to be supplied and sold. Draft variants
  remain unavailable and can be activated later. Product details cannot be
  edited after creation.”

The read summary labels the value **Product status after creation**, with
“Cannot be supplied or sold. All variants must remain Draft.” or “Cannot be
edited once created.” **Edit details** opens the existing inline editor.

Under a Draft product, Active remains visible but disabled in each variant dropdown.
Its description reads “Product is Draft. Change its status in Product details.”
This explanation appears beside the restricted option, with no extra action in the
list or repeated restriction above the table. Under an Active product, the option
is enabled and its restriction description is removed. The table introduction
explains that Active variants can be supplied and sold and Draft variants cannot.

| Product status change | Behavior |
| --- | --- |
| Draft → Active | Applying enables Active in variant controls; existing variant choices stay unchanged. |
| Active → Draft, no Active variants | Apply normally without additional confirmation. |
| Active → Draft, some Active variants | Show the affected count and change the editor action to **Apply and set N variants to Draft**. |

Selecting the Draft radio alone does not change variant values. Only a valid
Apply changes the product and affected variants together, including variants not
yet rendered. Cancel preserves the previous values. Switching the radio back to
Active removes the notice and restores **Apply changes**. Other variant fields
remain untouched. Final configuration validation also rejects Active variants
under a Draft product, including collapsed or offscreen rows.

The table restriction and inline confirmation belong to the redesigned route;
both routes share final validation. Availability descriptions express status
eligibility; they do not promise stock availability or automatic storefront
publishing, which depend on further service rules.

## Applying edits and saving

| Action | Scope | Persists to the service? |
| --- | --- | --- |
| Review variants | Generates the local variant collection. | No. |
| Apply changes in shared details | Validates and copies shared fields; when explicitly confirmed, also sets Active variants to Draft. | No. |
| Edit a table field | Updates that variant in the creation form. | No. |
| Apply changes in the attributes dialog | Copies the local attribute selection into the edited variant. | No. |
| Activate and select a draft catalog entity | Activates the category, attribute, or attribute value, then selects it. | Yes, immediately and across the catalog. |
| Create product | Submits the product and the full variant collection. | Yes, on successful service response. |

### Shared details editor

The inline editor replaces the summary rather than appending a second copy of
the fields. It starts with a snapshot of the applied values. **Apply changes**
validates that editor and stays open if invalid. **Cancel** discards its local
edits and editor errors without changing the applied product or variants.

Errors belong inside the editor, not in the read summary. A final client-side
validation failure or server error affecting shared details (`name`, `category`,
`status`, or `description`) opens the editor. Initial focus prefers an invalid
field; otherwise it goes to the first focusable control. Leaving the editor
restores focus to **Edit details**. **Create product** is disabled while shared
details are being edited, preventing submission of older applied values while
newer changes are still visible, and **Edit details** is disabled while a
creation request is in flight.

### Variant attributes dialog

The dialog identifies the variant and states that changes apply only to it. The
user can add attributes absent from setup, remove original attributes, and change
or clear values. The editor permits one value per attribute in both modes, because
a variant cannot have several values of the same attribute.

Changes stay local until **Apply changes**. Cancel discards them. Applying does
not rename the variant, regenerate siblings, change the row count, or trigger
whole-product validation. A nonempty selection clears the missing-value error
immediately. Duplicate messages stay in place until the next ordinary variant
edit after a submission attempt or the next **Create product**.

The dialog does not enforce a valid final combination on Apply. In multiple mode,
an empty selection shows the local **Select at least one attribute value** message
in the expanded row; missing or duplicate combinations block final creation.
Removing a value chip directly in the row is a normal form change, distinct from
applying the dialog snapshot.

## Selecting draft catalog entities

The [catalog lifecycle rules](catalog-lifecycle.md) define status meaning,
activation prerequisites, and permanent edit restrictions. This section defines
how product creation presents and applies those rules.

### Selection and review flow

1. Keep Draft categories, attributes, and values searchable with a **Draft**
   badge. Hiding them would make a known catalog record appear to be missing.
2. Select Active entries directly. Attempting to add a Draft entry opens review
   without changing the current selection or triggering the field's blur/change
   validation.
3. Load current data and identify the entity being reviewed. Show a category's
   parent and name, an attribute's name, or the attribute and value together.
4. Explain the entity-specific permanent consequence in one compact notice.
   Keep **Cancel** before **Activate and select**; offer a tertiary details link
   with an external-link icon that opens management in a new tab. Value review
   links to its parent attribute's details.
5. **Activate and select** requests activation and selects only after the response
   confirms Active. A review that finds the entity already Active offers a
   selection action instead, without another activation write.
6. Cancel leaves the existing selection intact and restores focus. While activation
   is pending, prevent duplicate confirmation and dismissal so the result is not lost.

Returning from the management tab refreshes the review. External activation does
not automatically select anything; the user still confirms selection. This gives
users a way to inspect more context while keeping the product form in place.

### Loading, eligibility, and failures

| Review | Data needed before confirmation |
| --- | --- |
| Category | Current category details. |
| Attribute | Current attribute details and its values, with both reads successful. |
| Attribute value | Current parent attribute and its values; the chosen value must still exist and the parent must be Active. |

A Draft parent blocks value confirmation and directs the user to attribute
management; the review never activates the parent implicitly. Do not infer an
equivalent parent-category requirement without a service contract.

Use Skeleton placeholders only for metadata awaiting fresh data. Known names and
badges size their placeholders through content; unknown information can use an
approximate size. Keep the explanation, notice, details link, and actions visible
to reduce layout movement. Allow long names to wrap naturally. Background refresh
retains loaded content, and loading is announced to screen readers.

Disable confirmation while checking data or after a failed read. Failed reads
offer retry. A missing value explains that it is no
longer available. Activation errors remain inline with the review open and the
previous selection unchanged, allowing another attempt.

### Selection scope and nested editing

Single selection replaces the previous value only after confirmation. Multiple
selection adds the confirmed entry while preserving existing choices. Removing
an attribute or clearing a value never requires activation. Already added
attributes remain disabled in add controls.

Use the reviewed names and statuses when selecting records. Refreshing catalog
data can update existing option labels and statuses, but must not automatically
add new attributes or values to the product configuration. The attribute editor
keeps these selection changes local until its own **Apply changes**.

The shared Dialog owns focus, including when a review opens inside the variant
attribute editor. Closing or confirming the review must not apply or close the
parent editor. Catalog activation is already persisted even if the user later
cancels that editor; the review notice must make this distinction clear.

### Implementation scope

Shared resource selectors live under their category or attribute feature and
support workflows that permit Draft selection. Product-specific review wrappers
live under `products/shared` and apply the rules above.

Category, unit of measurement, and attribute review are used in product creation.
Units of measurement also reuse the review wrapper when creating or editing a
variant on product detail. Value review is used in redesigned setup and in the
variant attribute editor, supporting single and multiple selection. The legacy
setup's value toggle controls have not been migrated. Existing validators reject
a Draft category or unit of measurement. Selection review does not add fresh
status requests to every final submission or replace service
enforcement.

## Validation and request outcomes

| Check | Current rule |
| --- | --- |
| Shared product details | Non-blank name, selected category, and supported Draft or Active status. A Draft category is rejected. |
| Variant name | Required after trimming whitespace. Duplicate names are allowed by the current client validator. |
| SKU and barcode | Required after trimming; each must be unique across the submitted variants. Every conflicting row receives an error. Comparison is case-sensitive. |
| Variant status | Must be Draft or Active. Active is invalid when the product is Draft. |
| Variant unit of measurement | Required. Explicitly Draft units are rejected until activated. |
| Attribute values | At least one per variant in multiple mode; optional in single mode. At most one value per attribute in each variant. The service rejects several with `MULTIPLE_ATTRIBUTE_VALUES_FOR_SAME_ATTRIBUTE`. Non-empty value sets must be unique across variants, ignoring ID order and repeated IDs. |
| Description | Optional for the product and each variant. |
| Validation scope | All variant values, including collapsed and offscreen rows. |

Setup and editor fields reveal required errors on blur or submission and update
them during correction. Final validation runs again because values can change
after generation. An earlier successful setup or Apply is not a substitute for
checking the current configuration.

On a failed creation attempt, rows with errors in hidden detail fields open;
errors confined to name, SKU, barcode, unit, or status do not expand a row.
Already open rows stay open. The error summary counts affected variants. A failed submit and
**Go to first variant error** pin the first invalid variant, open its details
if needed and focus the control. After the row mounts, recovery uses the current
errors in visual order and the target control's stable ID. An attribute error
describes both the labelled group and its Add or Edit button. Unmounted variants
retain their errors. Opening details manually does not scroll the page.

While the creation request runs, the action reads **Creating product...** and is
disabled. Adding, editing and removing variant attributes is disabled too.
An open attribute draft can be cancelled, but Apply waits until the request
finishes so the option list and selected IDs stay in sync. Submission trims product and variant names, SKUs, barcodes, and
descriptions. Blank descriptions are omitted. The payload contains the category
ID, product fields, and every variant with its `unitOfMeasurementId` and
`attributeValueIds`.

A service failure keeps the review and entered values available. Mapped RFC 9457
`VALIDATION_ERROR` responses and domain conflict codes
(`PRODUCT_NAME_ALREADY_EXISTS`, `PRODUCT_VARIANT_SKU_ALREADY_EXISTS`,
`PRODUCT_VARIANT_BARCODE_ALREADY_EXISTS`) attach inline to shared product
details (reopening **Product details** automatically) or to matching variant
rows and suppress redundant error toasts. Unmapped, unmounted, or non-field
failures fall back to an error toast. See
[product creation server errors](../todos/product-creation-server-errors.md) for
remaining cross-app validation policy items. Catalog-wide identifier uniqueness
and final eligibility remain server concerns; client checks only compare the
variants in this form and do not re-fetch every selected entity's status on
submission.

## UX decisions and rationale

| Decision | Rationale |
| --- | --- |
| Separate setup from review and creation. | Let users understand the combinations before entering identifiers for each variant. |
| Show a live count and one-product context. | Make the effect of value selections visible and avoid confusing variants with separate products. |
| Label name, category, description, and status explicitly in the summary. | Values alone can be ambiguous, especially when product and category names resemble each other. |
| Keep name, category, and status together; place description beside them on wider screens. | Avoid gaps caused by unrelated content heights and give longer descriptions their own space. |
| Use **Status after creation** and neutral status text. | Avoid suggesting an unsaved product is already active. |
| Explain the Draft restriction once above the table and disable its Active options. | Prevent invalid choices and provide a direct route to change product status without repeating a message on every row. |
| Confirm affected variants in the existing inline editor before applying Draft. | Make the scope explicit without silently overwriting variant choices or adding another dialog. |
| Use an inline editor for shared details and a dialog for variant attributes. | Keep product context visible while giving attribute additions and removals a bounded Apply/Cancel flow. |
| Keep variant name, SKU, barcode, and status visible in table columns. | Support comparison and completion of the frequent per-variant fields without opening every row. |
| Use a labelled **Show details / Hide details** button with a chevron. Start all rows closed. | Make expansion discoverable without forcing a large first row open. The button column fits its content. |
| Allow several rows to be open and separate expanded groups with a narrow gap interrupting the green edge. | Support comparison while making sibling boundaries visible. Keep the content background neutral. |
| Use fixed-height, non-resizable description textareas. | Preserve a predictable expanded-row layout. |
| Put the variants heading and instructions in the DataTable top section. | Keep collection context outside the scrolling table body. |
| Use **You’re creating 1 product with N variants** in the action bar. | Explain the result of submission without falsely declaring incomplete variants “ready.” |
| Reuse combobox selection patterns in setup and the attribute editor. | Reduce the number of interaction patterns users must learn. |

## Large collections and accessibility

Review uses [one editable collection](../forms.md#large-editable-collections).
The [variant collection](../../apps/store/src/features/products/add/CreateProduct/utils/entryCollection.ts)
binds the single `productVariants` field and maps indexed errors to variant IDs.
Generation assigns each variant a `clientId` once, using its original position
because the review order is fixed. The ID stays out of requests. The table,
expanded details and error recovery use the stored ID even when a name or SKU
changes. Recovery looks up the current form position by ID before focusing a
control. It never parses the ID as a row number.

The [table](../../apps/store/src/features/products/add/CreateProduct/ProductVariantsTable.tsx)
uses `compareCollectionRows` for two subscriptions. The row model reads only IDs,
so renaming a variant keeps mounted measurement observers attached. The label
subscription also compares names so the toggle and expanded region update.
Each cell subscribes to its own live value and errors.

The [columns](../../apps/store/src/features/products/add/CreateProduct/columns.tsx)
use `row.index` for the field position and `row.original.clientId` for errors and
blur history. Columns and expanded details share a module-level
[cell factory](../../apps/store/src/features/products/add/CreateProduct/variantCells.ts).
The status selector, change handler and validator all use
[canSetVariantStatus](../../apps/store/src/features/products/add/CreateProduct/utils/validations.ts)
to enforce the parent product's status.

Each submit checks the entire configuration with a fresh duplicate index.
After the first attempt, [incremental validation](../../apps/store/src/features/products/add/CreateProduct/utils/variantValidation.ts)
checks the changed cell and any peers whose duplicate status changed. It sends
their messages to the [shared error handler](../form-concepts.md#who-owns-incremental-form-errors).
This lets a valid retry clear stale duplicate messages immediately after Apply.
The [duplicate index](../../apps/store/src/features/products/add/CreateProduct/utils/duplicateIndex.ts)
groups row positions by trimmed SKU, trimmed barcode and normalized attribute
set. It lives with the table, so scrolling cannot discard a group's members.
It builds on the first correction and rebuilds after a bulk replacement.

When a group shrinks from two rows to one, its remaining row loses the duplicate
error. When it grows from one to two, its original row gains the error. Larger
groups keep their existing errors. Applying an attribute draft updates membership
and queues affected rows for the next validation event. Removing a chip directly
runs the ordinary edit path. Client corrections retain unrelated errors.

The table renders every variant through 30 rows. Above 30 it uses the
[shared virtualizer](../data-tables.md#row-virtualization) with document scrolling.
Only the viewport, overscan, endpoints and focus neighborhood stay mounted.
Generation, counts, validation and submission still cover the entire collection.
Browser Find and screen reader browse mode can only reach mounted content.
Tab and Shift+Tab traverse the collection by keeping adjacent rows available.

The initial estimate is 73 px per collapsed row. The table measures both rows
of each open variant together, including any error text. Expansion state and
attribute selections live outside mounted cells. Scrolling away and back
restores the same details and values. Focus inside details pins the parent.

Collapsed detail content mounts when opened and unmounts when closed. Values
remain in the form and must survive reopening. Row order is fixed; there is no
row deletion or reordering in this step. The shared table supplies semantic detail
rows, expanded state, and toggle labels identifying the variant.

Inline editor focus uses the shared [accessibility focus hooks](../accessibility-focus.md).
The shared Dialog owns modal focus, including nested draft reviews; closing a
review must not apply or close the parent attribute editor. Narrow layouts stack
field groups; the table retains its column minimum widths and horizontal scrolling.
This does not establish complete mobile usability for the surrounding app shell.

## Limitations and future decisions

- **Images:** setup copy mentions shared photos, but upload, preview, persistence,
  and inheritance are not implemented. Treat the visible image areas as unfinished.
- **Batch editing:** not implemented. Define selected-row scope and overwrite rules
  before adding it.
- **Returning to setup:** no back/regenerate flow or merge policy for preserving
  manual edits. Define those rules before exposing regeneration.
- **Recovery:** no autosave or persisted creation draft. Draft status is a status
  to save on creation, not evidence of an existing saved record.
- **Availability:** the product/variant status dependency is defined above;
  confirm any further service rules before promising storefront visibility or
  availability in a particular supply or sale.
- **Validation architecture:** the existing submission-attempt visibility mechanism
  remains temporarily. Follow the [application-wide validation TODO](../todos/form-validation.md)
  after the product creation work rather than introducing a separate policy here.
- **Legacy parity and cleanup:** decide when the new route replaces the old one,
  migrate remaining selectors, and consolidate the incremental composition.

## Evidence and implementation references

These decisions come from the incremental product-creation design discussions and
the implementation inspected on 2026-11-02. They are product decisions, not
findings from usability testing. Existing behavior tests provide regression
coverage; this documentation change does not represent a new test run.

- [Creation workflow](../../apps/store/src/features/products/add/CreateProduct/CreateProduct.tsx)
  composes the two steps and opens shared editing for client errors.
- [Generation rules](../../apps/store/src/features/products/add/CreateProduct/utils/productGeneration.ts)
  and [generation tests](../../apps/store/src/features/products/add/CreateProduct/utils/productGeneration.test.ts)
  define combinations, names, and copied values.
- [Validation rules](../../apps/store/src/features/products/add/CreateProduct/utils/validations.ts)
  and [validation tests](../../apps/store/src/features/products/add/CreateProduct/utils/validations.test.ts)
  cover required fields, limits, and duplicates.
- [Workflow tests](../../apps/store/src/features/products/add/CreateProduct/CreateProduct.test.tsx)
  cover generation modes, shared editing, cancellation, attribute changes, and submission.
- [Variant error recovery](../../apps/store/src/features/products/add/CreateProduct/utils/productVariantErrorRecovery.ts)
  identifies rows with hidden errors and resolves the first invalid control in
  column order. Keep this order aligned with the table when changing columns.
- [Recovery tests](../../apps/store/src/features/products/add/CreateProduct/utils/productVariantErrorRecovery.test.ts)
  check which details open and which control receives focus.
- [Variant table tests](../../apps/store/src/features/products/add/CreateProduct/ProductVariantsTable.test.tsx)
  cover hidden-error expansion, applying attributes without validation, virtualization,
  retained focus, and submission of the full collection.
- [Attribute editor tests](../../apps/store/src/features/products/shared/EditProductVariantAttributesDialog/EditProductVariantAttributesDialog.test.tsx)
  cover local selection and nested activation reviews.
- [Category review tests](../../apps/store/src/features/products/shared/ProductCategoryCombobox/ProductCategoryCombobox.test.tsx),
  [attribute review tests](../../apps/store/src/features/products/shared/ProductAttributesCombobox/ProductAttributesCombobox.test.tsx),
  and [value review tests](../../apps/store/src/features/products/shared/ProductAttributeValuesCombobox/ProductAttributeValuesCombobox.test.tsx)
  cover selection, cancellation, focus, loading and activation failures, pending
  requests, external activation, and refreshed options. Value review also covers
  parent prerequisites, missing values, and reuse of reviewed statuses.
- [Submission mapping](../../apps/store/src/features/products/add/CreateProduct/utils/submitAction.ts)
  and [submission tests](../../apps/store/src/features/products/add/CreateProduct/utils/submitAction.test.ts)
  cover payload normalization and service errors.
- [Shared DataTable documentation](../data-tables.md) and [form conventions](../forms.md)
  describe reusable implementation contracts.

## Keeping this specification current

Update this document with changes to generation rules, defaults, validation,
editing scope, persistence, or navigation in the same change as the implementation
and relevant tests. Keep accepted behavior separate from future decisions. Maintain
shared status and activation rules in the catalog lifecycle document and reusable
implementation conventions in the shared guides.
