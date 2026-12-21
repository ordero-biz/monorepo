---
name: feature-page-layout
description: Compose protected routes, list and detail pages, editors, breadcrumbs, sidebar links, action menus and sticky or fixed contextual action bars across apps.
---

# Feature pages and actions

Work from the owning app's `src`. Follow [feature boundaries](../../../docs/features.md) and reuse the local shell, routes and navigation adapters. Shared controls come from `@ordero/ui`. Use the Store examples below as references when another app needs similar behavior. Keep imports within the app and shared packages.

## Route and navigation

- Look under `app/(protected)`. Its layout owns `requireAuthenticatedRoute`, initial sidebar collapse and `BaseLayout`. Keep page modules thin. Await `params` or `searchParams` and prefetch through [shared query options](../platform-http-requests/SKILL.md) when needed. Import client workflows through `@/features/<resource>`.
- Use the app's `lib/client/routes.ts` for static `clientRoutes` and dynamic `get…Route` helpers. Add a sidebar destination only when it belongs in navigation. Link only to implemented pages.
- Platform defines its sidebar in `features/app-shell/sidebarSections.tsx`. See `features/stores/add/AddStorePage.tsx` for returning to the list after invalidation. Store keeps query names and parsers under `lib/domain/<resource>` and sidebar configuration in `features/app-shell/sidebar/sidebarSections.tsx`. Its longest matching path wins, so test nested list and detail links.
- Use links for destinations, buttons for commands. Use `router.push` for a deliberate new history entry. Creation that replaces the transient add form can use `router.replace`, as in `features/supplies/add/CreateSupply/CreateSupply.tsx` and `features/surpluses/add/CreateSurplus/CreateSurplus.tsx`, opening the new record's detail page. Respect each workflow's destination.
- Keep initial errors retryable. With a dirty editor preserve existing data on transient refetch failure, but hide cached data on terminal `403` or `404` responses. Mount per record ID so changing IDs resets local state and refreshing a version preserves edits. See `features/transfers/detail/TransferDetail`.

## Choose a detail editor

| Scope of the edit | Pattern | Example |
| --- | --- | --- |
| A few fields opened from a detail header | Open a controlled dialog. Keep the detail visible and retain entered values if saving fails. | [Category detail header](../../../apps/store/src/features/categories/detail/CategoryDetail/CategoryDetailHeader.tsx) |
| One independently editable section | Switch the card between summary and form. Keep its owner mounted so focus can return to the edit button. | [Product details card](../../../apps/store/src/features/products/detail/ProductDetail/ProductDetailsCard.tsx) |
| A whole document whose actions change with status | Give the draft a full-page editor. A completed supply shows a summary, while an in-transit transfer opens receiving. Follow the [draft refresh rules](../feature-form-architecture/references/versioned-refresh.md) if status changes during an edit. | [Supply](../../../apps/store/src/features/supplies/detail/UpdateSupply/UpdateSupply.tsx) and [transfer](../../../apps/store/src/features/transfers/detail/UpdateTransfer/UpdateTransfer.tsx) |

## Header and trail

Use `PageHeader.Root` with `PageHeader.Left` for the title, optional resource status chip and trail. Omit single-item breadcrumbs on top-level list pages (the sidebar already shows the current destination); reserve breadcrumb trails for nested detail, create and edit routes. Existing top-level list headers built before this convention (other than `ProductsListHeader`) still render single-item breadcrumbs until migrated. Use `PageHeader.Right` for relevant triggers and a labelled overflow menu. Gate edit, activate, delete and related actions independently using [the resource lifecycle](../entity-lifecycle-workflows/SKILL.md). See `features/categories/detail/CategoryDetail/CategoryDetailHeader.tsx` and `features/warehouses/detail/WarehouseDetail/WarehouseDetailHeader.tsx`.

Define the list crumb once in `features/<resource>/shared/breadcrumbs.ts` with stable `id`, `label` and `href: clientRoutes.…`. Shared `Breadcrumbs` supplies the navigation landmark, separators and `aria-current="page"`. The last item is the current page, with a stable ID, a record label or “New …”, and no href. Supply Next links through the app's `renderLink` adapter. Store uses `AppBreadcrumbs` from `@/lib/components/AppBreadcrumbs`. A prefilled warehouse does not change the transfer's root crumb.

```tsx
<AppBreadcrumbs
  items={[
    transfersRootBreadcrumb,
    { id: 'current-transfer', label: 'New transfer' },
  ]}
/>
```

Keep menu/dialog state in the workflow. Render controlled dialogs outside transient menu content. Give icon triggers an accessible name including the record. Guard close while committing and check return focus. For inline editing see [accessibility-focus](../accessibility-focus/SKILL.md).

## Persistent and selection actions

For new sticky positioning, scrolling or viewport behavior, consult [Modern Web Guidance](../modern-web-guidance/SKILL.md).

Use [web performance](../web-performance/SKILL.md) for unexpected shifts from late content or persistent actions, and [Next.js rendering](../nextjs-rendering/SKILL.md) when changing the route shell or loading boundaries.

Use a persistent bar for ongoing editor or review actions and a conditional one for selected rows. Many read-only details need only the header. Follow `features/transfers/shared/TransferEditorForm/TransferActions.tsx` or `features/attributes/list/AttributesList/AttributesList.tsx`.

- Let the app shell own placement, sidebar offset and content width. Store uses `BaseLayoutContextualActionBar` from `@/features/app-shell` for fixed placement. Keep the equivalent wrapper local to the target shell. Put `ContextualActionBar.Root` from `@ordero/ui` inside with a distinct `ariaLabel`. Its `Left` holds a summary or selection count and Clear. Its `Right` holds commands, including `FormConflictResolver.ReviewButton` in Store's refreshable editors.
- Switch the same slot to bulk actions when selected. Restore normal actions on clear. Reserve bottom space for persistent bars as in `TransferActions`. Check wrapped controls at narrow widths and with expanded and collapsed sidebar. The final row and focused control must remain reachable.
- Give non-submit buttons `type="button"`. Guard click, keyboard submit and confirmation paths consistently for pending and read-only state. Keep the pending label on the chosen intent. See [form orchestration](../feature-form-architecture/SKILL.md).

Verify breadcrumb destination and current text, menu availability by status, named complementary regions, selection swapping, keyboard focus, confirmation cancellation and post-save history. Use browser checks for overlap and scrolling.
