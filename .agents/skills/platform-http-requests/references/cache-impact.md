# Map each successful write to cached consumers

Search `apps/store/src/lib/query` for the actual key builders, then search hooks, option wrappers, prefetch pages and success callbacks for their consumers. For Platform check `lib/hooks`. For each changed field identify which views show it, whether records enter or leave a collection, and which owners held it before and after.

| Example | Keys and effects to check |
| --- | --- |
| Category reparent | `categoriesQueryKeys.list` includes options. The edited detail and `children(oldParent)` and `children(newParent)` live elsewhere. Deduplicate owners and handle a null parent. See `features/categories/detail/UpdateCategory/UpdateCategoryDialog.tsx`. |
| Attribute value | `attributesQueryKeys.values(id)` lives under its attribute detail. Dropdown lives under list. Check parent, nested records and displayed status/counts. |
| Unit of measurement | `unitsOfMeasurementQueryKeys.list` includes options and `detail(id)` is separate. Editing a unit (including `symbol` on an Active unit) also invalidates `warehousesQueryKeys.allStock`, `productVariantsQueryKeys.list` and `productGroupsQueryKeys.details`. See `features/units-of-measurement/detail/UpdateUnitOfMeasurement/UpdateUnitOfMeasurementDialog.tsx`. |
| Product or variant | Group list, group detail and variant list have separate keys. See `features/products/shared/invalidateProductQueries.ts`. Variant options share the variant list prefix. |
| Supply or transfer | Resource list prefixes include nested warehouse lists. Transfer summaries also live there. Detail is separate. Stock and inventory value live under warehouse stock and detail. Check the affected warehouse or both transfer ends when movement occurs. |
| Deletion | Remove obsolete detail and descendants, refresh surviving collections and owners. Clear parent selection only after success. Leave the deleted detail route when appropriate. |

Seed an exact detail only with a complete authoritative response. Protect newer versions against late responses. Invalidate affected prefixes for unknown pages, filters and sorts. Verify prefix coverage, including any `exact` or predicate restrictions. Avoid indiscriminate cache clears outside session changes.

Exercise an existing warm cache, a visible dependent view and a later revisit. Assert the relevant seed, invalidation or removal at the workflow boundary and verify no redundant parent `refetch` after awaited invalidation. Test failure and no-op leave caches and navigation intact.
