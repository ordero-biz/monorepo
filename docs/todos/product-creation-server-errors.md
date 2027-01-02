# Temporary TODO: Product creation server errors

Status: partially completed (RFC 9457 mapping shipped).

Shipped behavior:

- `POST /api/v1/products` maps RFC 9457 `VALIDATION_ERROR` fields and domain
  conflict codes (`PRODUCT_NAME_ALREADY_EXISTS`,
  `PRODUCT_VARIANT_SKU_ALREADY_EXISTS`,
  `PRODUCT_VARIANT_BARCODE_ALREADY_EXISTS`) inline to shared product details or
  matching variant rows and suppresses redundant error toasts.
- Server errors targeting shared product details (`name`, `category`, `status`,
  `description`) initialize field metadata on the form, reopen
  `ProductDetailsEditor`, and fall back to a toast when no editor callback is
  provided.
- **Edit details** is disabled while creation is in flight so an already-open
  editor cannot miss incoming server errors.

Remaining open items (coordinate with
[the application-wide form validation TODO](form-validation.md)):

- Decide whether resubmitting an unchanged value should be blocked or allowed
  after a service rejection across forms.
- Confirm whether stale catalog reference conflicts (e.g. `CATEGORY_NOT_FOUND`
  on concurrently deleted/deactivated records) should map to inline combobox
  errors rather than falling back to a toast.
