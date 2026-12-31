---
name: entity-lifecycle-workflows
description: Implement entity status transitions across apps, including Draft and Active rules, activation dialogs, dependent statuses, document completion and read-only states.
---

# Resource lifecycle

Identify the resource, current persisted status, unsaved choices, allowed commands, confirmation, returned state and downstream effects. Check the owning app's domain types, affected feature, business rules and behavior tests. Follow [platform-http-requests](../platform-http-requests/SKILL.md) before checking or implementing a backend operation. Endpoint availability alone does not establish a UI requirement.

## Establish the transition rules

For each state determine who can view, edit or transition the record, which prerequisites apply, what can be reversed and how related records change. Treat local form choices, saved drafts and permanent commands separately. Use the target resource's own statuses and rules even when two apps display the same label.

## Store examples

These examples use `apps/store/src/lib/domain/<resource>/{constants,types}.ts` and the corresponding Store features. Apply each rule only to its resource.

| Resource | Behavior to preserve |
| --- | --- |
| Category | Permanent activation locks editing. Do not infer parent eligibility from its name or hierarchy. |
| Attribute | Active locks its name. Values remain individually manageable. Activation leaves their statuses alone. |
| Attribute value | Activation requires an Active parent and locks this value alone. Check both single and bulk creation. |
| Supplier, unit, warehouse | Check the resource header and dialog. Activation and permission to edit are distinct. An Active warehouse offers Create transfer while still supporting Edit. |
| Product and variants | In setup these are unsaved choices. Draft product requires Draft variants. Active allows a mix including all Draft. Existing product activation leaves variant statuses unchanged. |
| Supply and surplus | Draft or Completed. Apply stock effects on completion. Supply has a versioned editor and read-only completed view. Surplus has list, create and read-only detail routes. |
| Transfer | Draft can be edited and started. In transit supports receiving (with discrepancy review) and rejecting. Completed shows a read-only route, receipt log and quantity differences. Rejected shows a return-direction route, rejection log, reason, comment and supports receiving the return back at the source warehouse (with discrepancy review). Returned and other unsupported statuses use fallback detail content. |

For catalog changes read [catalog lifecycle](../../../docs/product/catalog-lifecycle.md). For staged setup see [product generation](references/product-generation.md). For inventory documents see [warehouse workflows](references/warehouse-workflows.md).

## Implement a persisted command

- Reuse the app's domain constants and status presentation, such as Store's feature `shared/*StatusChip`. Use `@ordero/ui` `<Alert severity="neutral">` (which defaults to `variant="soft"` and `role="note"`) for non-blocking Draft or locked-field status banners, gated on the authoritative latest status (not a stale draft `baseline` during a remote read-only conflict) and hidden when the owning query is in an error state (`!query.isError`). Gate actions in headers, menus, row controls and entry points independently. Identify the record and consequence in confirmation. Check stale data and pending state again at the decision point.
- Keep non-form command state in a feature `useMutation` hook, such as `useActivate…`. Use a narrow status update where supported. For permanent activation verify the returned entity is Active before success or selection using Store's `assertActivationConfirmed` helper (`apps/store/src/lib/utils/assertActivationConfirmed.ts`).
- For a draft selected inside another workflow follow [feature-selectors](../feature-selectors/SKILL.md). For a multi-intent form use [feature-form-architecture](../feature-form-architecture/SKILL.md). Prevent repeated writes and preserve work on rejection. Give a visible recovery path.
- On success reconcile status, actions, detail, list, dropdowns and dependent views. Respect an already completed irreversible change even if the surrounding form is cancelled. Avoid duplicate explicit refetches after invalidation.
- After successful deletion from the record's detail page, use `router.replace` to navigate to the surviving list or parent. Browser Back should skip the deleted detail entry. Assert that success replaces the route and that failure leaves the user on the detail page.

Test allowed and forbidden transitions, cancel, pending, failure, unexpected returned status, already-active records and the next view. Update the applicable workflow document and behavioral tests when business rules change. If a guide and current behavior diverge, describe the discrepancy and use the requested scope to resolve it.
