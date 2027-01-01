# Catalog Entity Lifecycle Rules

Status: accepted for the current implementation. Updated: 2027-01-01.

Categories, attributes, and attribute values have their own Draft / Active
lifecycle. These rules apply to the catalog entity regardless of whether it is
activated in catalog management or while preparing a product. They do not define
the lifecycle or sale availability of products and product variants.

## Status meaning

**Draft** means the entity is still editable and is not eligible for assignment
to a product. A draft remains a saved catalog record; it is not an unsaved form.

**Active** means the entity is eligible for product assignment, subject to service
validation. Activation is permanent and changes the shared catalog record, not
just its use in the current form. Cancelling a product or abandoning an editor
does not roll it back.

## Entity-specific rules

| Entity | Consequence of activation | Prerequisite or related behavior |
| --- | --- | --- |
| Category | The category is no longer editable. | An Active category cannot have a Draft parent (`ACTIVE_CATEGORY_REQUIRES_ACTIVE_PARENT`). The service remains authoritative for activation eligibility; the product selection flow does not infer a parent-category status requirement client-side. |
| Unit of measurement | The unit name is no longer editable. Symbol and comment remain editable. | Activation is permanent across the catalog. |
| Attribute | The attribute name is no longer editable. Values can still be added and managed according to their own lifecycle. | Activating the attribute does not activate its existing values. |
| Attribute value | The value is no longer editable. | Its parent attribute must be Active. Activating one value does not activate sibling values or its parent. |

“Values remain manageable” does not mean an Active value can be renamed. Draft
values remain editable; Active values retain the restrictions above. An Active
attribute can therefore contain both Draft and Active values.

## Category business rules

Confirmed against `POST /api/v1/categories` and `PATCH /api/v1/categories/{id}`:

- **Required, unique name (case-sensitive):** Category names must not be blank
  (`VALIDATION_ERROR` / `CATEGORY_NAME_MUST_NOT_BE_BLANK`). Duplicate names are
  rejected with `409` (`CATEGORY_NAME_ALREADY_EXISTS`); uniqueness checks are
  case-sensitive (for example, `"Coffee & Tea"` and `"cOFFEE & tEA"` are treated
  as distinct names by the service).
- **Parent status prerequisite:** Creating an Active category under a Draft
  parent is rejected with `409` (`ACTIVE_CATEGORY_REQUIRES_ACTIVE_PARENT`).
  Activate the parent first or save the child category as a Draft.
- **No self-parenting or hierarchy cycles:** Updating a category's parent to
  itself or any of its subcategories is rejected with `400`
  (`INVALID_PARENT_CATEGORY`).
- **Parent / category existence:** Creating a category with a deleted or
  non-existent parent fails with `404` (`CATEGORY_NOT_FOUND`). On update,
  `CATEGORY_NOT_FOUND` can indicate either the edited category or the target
  parent no longer exists.
- **Deleting a parent category:** `DELETE /api/v1/categories` succeeds even
  when a category has children; child categories are detached (`parentCategory`
  becomes `null`) rather than deleted or blocking the request.
- **Name length constraint:** The backend does not currently validate a maximum
  name length before persistence on create or update; values exceeding the
  database column limit fail with `409` (`DATA_INTEGRITY_VIOLATION`) and surface
  as a form-level error.

## Attribute and attribute value business rules

Confirmed against `POST /api/v1/attributes`, `PATCH /api/v1/attributes/{id}`,
`POST /api/v1/attributes/{attributeId}/values/bulk`,
`PATCH /api/v1/attributes/values/{id}`, and `DELETE /api/v1/attributes`:

- **Required, unique names:** Attribute names (`ATTRIBUTE_NAME_MUST_NOT_BE_BLANK`)
  and attribute value names (`ATTRIBUTE_VALUE_NAME_MUST_NOT_BE_BLANK`) must not
  be blank. Duplicate attribute names return `409`
  (`ATTRIBUTE_NAME_ALREADY_EXISTS`); duplicate value names within an attribute
  return `409` (`ATTRIBUTE_VALUE_NAME_ALREADY_EXISTS` against existing values,
  or `ATTRIBUTE_VALUE_NAME_DUPLICATED_IN_REQUEST` for duplicates in the same
  create/bulk payload).
- **Parent attribute status prerequisite:** Creating or activating an Active
  attribute value under a Draft attribute is rejected with `409`
  (`ACTIVE_ATTRIBUTE_VALUE_REQUIRES_ACTIVE_ATTRIBUTE`).
- **Deleting an attribute with values:** Unlike categories (which detach
  children), deleting an attribute that still has attached values is rejected
  with `409` (`ATTRIBUTE_ARCHIVE_NOT_ALLOWED`). Delete all values first.
- **Name length constraint:** Overly long attribute or value names currently
  hit `409` (`DATA_INTEGRITY_VIOLATION`) and surface as a form-level error.

## Unit of measurement business rules

Confirmed against `POST /api/v1/units-of-measurement`,
`PATCH /api/v1/units-of-measurement/{id}`, and
`DELETE /api/v1/units-of-measurement`:

- **Required, unique name:** Unit names must not be blank (`VALIDATION_ERROR` /
  `UNIT_OF_MEASUREMENT_NAME_MUST_NOT_BE_BLANK`). Duplicate names return `409`
  (`UNIT_OF_MEASUREMENT_NAME_ALREADY_EXISTS`). Symbols are not required to be
  unique.
- **Active edit restriction:** Active units cannot have their name or status
  modified (`409` `UNIT_OF_MEASUREMENT_MODIFICATION_NOT_ALLOWED`); symbol and
  comment remain editable.
- **Deleting an in-use unit:** Deleting a unit assigned to any Draft or Active
  product variant is rejected with `409` (`UNIT_OF_MEASUREMENT_IN_USE`), with
  `details.productVariants` listing the referencing variants.
- **Field length constraints:** Overly long `name` or `symbol` values currently
  hit `409` (`DATA_INTEGRITY_VIOLATION`) and surface as a form-level error,
  while `comment` has no enforced length limit.

## Activation contract

- Explain the permanent consequence before requesting activation. Confirmation
  must identify the entity whose catalog record will change.
- A request is not proof of activation. Treat activation as successful only when
  the returned entity confirms Active; a failure must not be presented as success.
- The service remains authoritative for permissions, current state, and whether
  activation is allowed. Do not infer additional eligibility rules from names,
  hierarchy, or the fact that an entity is visible in a selector.
- Previously loaded status can become stale. The product review checks current
  data before offering confirmation; final service validation still applies.
- An entity may already be Active by the time it is reviewed. Selecting it then
  requires no further activation write.

The current workflow has no deactivation or activation-undo action. Any future
reversal, renaming, or migration policy requires an explicit change to these rules.

## Workflow-specific interaction

The product creation interaction is documented in
[Selecting draft catalog entities](product-generation.md#selecting-draft-catalog-entities).
That section owns selector visibility, review layout, loading and error states,
Apply/Cancel boundaries, and focus behavior. Those UI decisions are not general
restrictions on every resource selector: other workflows may need to select Draft
entities without activating them.

## Evidence and implementation references

These rules reflect the current management and product-creation interfaces,
reviewed on 2026-11-02. They are accepted product rules, not usability research
findings or a complete specification of every backend constraint.

- [Category creation submit mapping](../../apps/store/src/features/categories/list/CreateCategory/utils/submitAction.ts)
  and [category update submit mapping](../../apps/store/src/features/categories/detail/UpdateCategory/utils/submitAction.ts)
  (with their tests) document the confirmed category create/update backend error
  contracts.
- [Category activation](../../apps/store/src/features/categories/detail/CategoryDetail/ActivateCategoryDialog.tsx)
  and its [tests](../../apps/store/src/features/categories/detail/CategoryDetail/ActivateCategoryDialog.test.tsx)
  document the permanent edit restriction and request outcomes.
- [Attribute activation](../../apps/store/src/features/attributes/detail/ActivateAttribute/ActivateAttributeDialog.tsx)
  and its [tests](../../apps/store/src/features/attributes/detail/ActivateAttribute/ActivateAttributeDialog.test.tsx)
  distinguish the locked name from management of values.
- [Value activation](../../apps/store/src/features/attributes/detail/ActivateAttributeValue/ActivateAttributeValueDialog.tsx)
  and its [tests](../../apps/store/src/features/attributes/detail/ActivateAttributeValue/ActivateAttributeValueDialog.test.tsx)
  cover the value's permanent edit restriction.
- [Value creation tests](../../apps/store/src/features/attributes/detail/CreateAttributeValues/CreateAttributeValuesDialog.test.tsx)
  cover the restriction on Active values under a Draft attribute.

## Keeping this specification current

Update this document when status meaning, activation prerequisites, edit
restrictions, or permanent effects change. Update the affected workflow documents
and tests in the same change. Keep interaction details in the workflow specification
and cache mechanics in implementation comments and tests.
