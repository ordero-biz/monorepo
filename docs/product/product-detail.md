# Product Detail and Variant Management Rules

Status: accepted behavior for the Product Detail workflow (`/products/[id]`), with current limitations listed below.

Product detail lets store operators inspect a product and its variants, edit Draft records inline, add new Draft variants, permanently activate Draft products and variants, and delete Draft records.

Open a product from the **Products** list (Products mode) to navigate to `/products/[id]`.

## Data sources and SSR hydration

- The Server Component page at `apps/store/src/app/(protected)/products/[id]/page.tsx` prefetches `GET /api/v1/products/{id}` (`productGroupQueryOptions`) using `makeQueryClient()` and passes dehydrated state into `HydrationBoundary`.
- The backend detail response returns `productVariants` inline alongside the product's shared fields (`name`, `category`, `description`, `status`). Variant switching on the detail page reads directly from this hydrated product record without issuing per-variant `GET` requests.
- `ProductDetailsCard` and `ProductVariantSummary` render `@ordero/ui` `ImagePlaceholder` avatars; media upload is not implemented yet.

## Lifecycle and editability rules

| Entity & status | Editable | Status banner | Header actions |
| --- | --- | --- | --- |
| Product (`DRAFT`) | Yes (inline `UpdateProductForm`) | Neutral `Alert` explaining the product cannot be supplied or sold and variants must remain Draft until activation. | Neutral outlined **Edit**, primary **Activate**, overflow **⋮** (**Delete product**). |
| Product (`ACTIVE`) | No (read-only) | None (no `"Locked"` banner or wording). | None. |
| Variant (`DRAFT`) under `DRAFT` product | Yes (inline `UpdateProductVariantForm`) | Neutral `Alert`: *"Activate the product first before activating this variant."* | Neutral outlined **Edit**, disabled **Activate**, overflow **⋮** (**Delete variant**). |
| Variant (`DRAFT`) under `ACTIVE` product | Yes (inline `UpdateProductVariantForm`) | Neutral `Alert`: *"This variant cannot be supplied or sold until you activate it."* | Neutral outlined **Edit**, primary **Activate**, overflow **⋮** (**Delete variant**). |
| Variant (`ACTIVE`) | No (read-only) | None. | None. |

### Key lifecycle invariants

1. **One-way activation (`DRAFT -> ACTIVE`):** Neither products nor variants can transition from `ACTIVE` back to `DRAFT`. Activation requires confirmation in a dialog and checks that the backend response confirms `ACTIVE` status before reporting success.
2. **Parent-first dependency:** Activating a product does not automatically activate its variants; each variant keeps its own status and can be activated individually once the product is `ACTIVE`. While the product is `DRAFT`, variant activation is disabled.
3. **Concrete variant fields (no runtime inheritance):** Variants store their own concrete `name`, `description`, `sku`, `barcode`, `unitOfMeasurement`, and `attributeValueIds`. Editing a Draft product's name or description does not overwrite variant fields. Only `category` is enforced at the product level and displayed as read-only (*"Shared from product"*) on each variant.
4. **Draft-only deletion:** Only `DRAFT` products and `DRAFT` variants can be deleted from the detail page. Deleting a Draft product warns how many variants will also be deleted, removes `productGroupsQueryKeys.detail(id)` from the query cache, invalidates both product group and variant lists, and replaces the detail route with `/products` so browser Back skips the deleted product.

## Unified responsive master-detail layout (`?variant=<id>`)

One React component tree (`ProductVariantsSection`) handles both desktop and narrower viewports using the `?variant=<id>` URL search parameter and the `lg` (`1200px`) breakpoint:

- **Desktop (`>= 1200px`):** `ProductVariantListPane` (`lg:col-span-4`) and `ProductVariantDetailPane` (`lg:col-span-8`) render side by side. When `?variant` is unset or excluded by active filters, the detail pane defaults to the first matching variant.
- **Mobile / tablet (`< 1200px`):**
  - When `?variant` is unset, only `ProductVariantListPane` is visible.
  - Selecting a variant sets `?variant=<id>` and swaps to `ProductVariantDetailPane` full-width, exposing a mobile-only **Back to variants** button and a **Jump to variant** `Combobox`.
- **Shallow URL updates:** Variant selection updates `?variant=<id>` via `window.history.replaceState` (synced with Next.js `useSearchParams`), avoiding unnecessary `?_rsc=` server round-trips on variant switches. Switching variants adds no history entries, so browser Back leaves the product page. On narrow viewports use **Back to variants** to return to the list.
- **Header balance:** In `ProductVariantDetailPane`, the variant status chip sits on the left next to `< Prev / Next >` stepper controls (or next to the variant title when only one variant exists), keeping the right side focused on actions.

## Variant search and filtering

Filtering runs synchronously in memory against `product.productVariants` (`filterProductVariants`):

- **Status filter:** `ToggleButton.Group` with `All`, `Active`, and `Draft` (counts reflect total variants on the product).
- **Search query:** Split on whitespace; **every** space-separated token must match at least one of `variant.name`, `variant.sku`, `variant.barcode`, `variant.unitOfMeasurement.name`, `variant.unitOfMeasurement.symbol`, or `attributeValue.name` via case-insensitive `includes`. Attribute labels (`attribute.name`, such as `"Origin"` or `"Color"`) are intentionally excluded to avoid matching every variant on a product.
- **Empty / filtered states:** When active filters hide the current `?variant`, the detail pane falls back to the first filtered variant and `< Prev / Next >` steps within the filtered list. Creating a new variant clears active filters so the new variant is immediately visible and selected.

## Editing, creation, and cache rules

- **Partial `PATCH` updates:** `UpdateProductForm` (`PATCH /api/v1/products/{id}`) and `UpdateProductVariantForm` (`PATCH /api/v1/products/variants/{id}`) normalize values and diff against initial defaults via `getChangedValues`. Unchanged submissions close edit mode without sending a request and restore focus to the **Edit** trigger. Clearing a populated description sends `null`. Variant updates compare `unitOfMeasurementId` so label-only metadata changes do not trigger a `PATCH`.
- **Add variant (`POST /api/v1/products/{id}/variants`):** Opens `CreateProductVariantDialog` with a neutral Draft notice, side-by-side `SKU` and `Barcode` inputs on `sm+`, a required `Unit of measurement` selector (pre-filled when all existing variants share one active unit), and an optional attributes section showing a dashed empty placeholder when no attributes are assigned. New variants always start in `DRAFT` status and are selected automatically on creation.
- **Attributes editing (`EditProductVariantAttributesDialog`):** Shared between `CreateProduct`, `CreateProductVariant`, and `UpdateProductVariant`. When opened with zero assigned attributes, the attribute selector opens immediately without an extra click. Each attribute accepts one value, because the service rejects several values of one attribute in a variant (`MULTIPLE_ATTRIBUTE_VALUES_FOR_SAME_ATTRIBUTE`). If a saved variant already has several, all of them stay visible until the user removes the extra ones.
- **Cache invalidation:** Product and variant writes invalidate `productGroupsQueryKeys.detail(productId)`, `productGroupsQueryKeys.list`, and `productVariantsQueryKeys.list` (which also refreshes variant selector caches). Product deletion removes `productGroupsQueryKeys.detail(productId)` instead of invalidating it so the deleted record is not refetched. Editing a unit of measurement (`UpdateUnitOfMeasurementDialog`) also invalidates `productGroupsQueryKeys.details` and `productVariantsQueryKeys.list` so embedded variant unit labels and symbols stay fresh.

## Request failures

- **Create and edit:** the form stays open with the entered values. Field errors appear beside their inputs and the general message appears in a toast.
- **Activate and delete:** the dialog stays open, the record is unchanged on screen, and a toast explains the failure so the user can retry. Activation also fails when the response does not confirm `ACTIVE`.
- **Loading the product:** the page shows an error card with **Retry**.

## Current limitations and deferred work

- **No bulk variant actions yet:** Bulk selection / bulk archive (`DELETE /api/v1/products/variants`) is deferred.
- **Variant-row deep links from Products list:** `GET /api/v1/products/variants` does not currently include parent `productId`, so `ProductsList` links Products rows to `/products/[id]` but cannot link individual variant rows directly to `/products/[id]?variant=[variantId]`.
- **No media upload or optimistic concurrency yet:** Images remain placeholders, and product/variant DTOs do not expose a `version` field for `FormConflictResolver`.

## Implementation and tests

- [Route and SSR](../../apps/store/src/app/(protected)/products/[id]/page.tsx) and [prefetch tests](../../apps/store/src/app/(protected)/products/[id]/page.test.tsx)
- [Client API](../../apps/store/src/lib/client/api/products/index.ts) and [request tests](../../apps/store/src/lib/client/api/products/index.test.ts)
- [Detail UI and actions](../../apps/store/src/features/products/detail/ProductDetail/ProductDetail.tsx), [detail tests](../../apps/store/src/features/products/detail/ProductDetail/ProductDetail.test.tsx) and [variant mutation tests](../../apps/store/src/features/products/detail/ProductDetail/ProductVariantsSection.mutations.test.tsx)
- [Product editor](../../apps/store/src/features/products/detail/UpdateProduct/UpdateProductForm.tsx), [variant editor](../../apps/store/src/features/products/detail/UpdateProductVariant/UpdateProductVariantForm.tsx), [variant creation](../../apps/store/src/features/products/detail/CreateProductVariant/CreateProductVariantDialog.tsx) and [product deletion](../../apps/store/src/features/products/detail/DeleteProduct/DeleteProductDialog.tsx)
- [Variant attributes field](../../apps/store/src/features/products/shared/ProductVariantAttributesField/ProductVariantAttributesField.tsx), [attributes dialog](../../apps/store/src/features/products/shared/EditProductVariantAttributesDialog/EditProductVariantAttributesDialog.tsx) and the [attribute values editor](../../apps/store/src/features/products/shared/ProductAttributeFields/ProductAttributeValuesEditor.tsx) it shares with product creation
- [Routed E2E coverage](../../apps/store/e2e/ProductDetailVariants.spec.ts)
