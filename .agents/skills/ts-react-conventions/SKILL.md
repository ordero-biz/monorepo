---
name: ts-react-conventions
description: Apply Ordero TypeScript and React conventions when creating, changing or documenting modules, including JSX, conditional rendering, component types, feature structure, public barrels and client/server imports.
---

# TypeScript and React ownership

Follow [feature structure](../../../docs/features.md) and [package boundaries](../../../docs/packages.md). Look at the target app's actual routing and imports. Store has more resource workflows than Platform.

## Organize by workflow

When moving a client boundary or changing route rendering, consult [Next.js rendering](../nextjs-rendering/SKILL.md) for version-specific behavior.

- Keep pages under `src/app` focused on route inputs, guards, data preparation and composition. Expose workflow components through `src/features/<resource>/index.ts`. Keep server-only work out of client module graphs, including transitively through barrels.
- Use `list` for the collection and list-launched create dialogs, `add` for standalone creation, `detail` for existing records and their actions, `shared` for feature-local reuse. Keep simple single-purpose flows flat. See Store `features/categories` and `features/transfers`, or Platform `features/stores`.
- Give public component folders a local `index.ts`. Routes and other features consume the feature root. Use the nearest workflow entrypoint for sibling workflows and local relative imports for private hooks, columns, constants, validators and utilities. Avoid importing a feature's own root back into its implementation.
- Keep component props and local view models in the folder's `types.ts`. Omit unused scaffolding. Place Store resource entities and constants shared by features and lower layers under `src/lib/domain/<resource>`. Keep wire-specific DTOs with request helpers. Avoid `lib` imports from features or cross-app internals.
- Move code into a shared package only for genuine shared responsibility. Keep reusable UI independent of business rules, routing and form state. Extend `src/app/AppProviders.tsx` for app-wide client contexts.

## Table columns

Follow [column ownership](../../../docs/data-tables.md#column-ownership). Keep columns feature-owned and focused on presentation, subscriptions and action wiring. Keep business logic out of renderers, accessors and footers. Put calculations, rounding, validation and eligibility rules in pure feature helpers. Reuse the helper for every view of the same value and test the rule without rendering the table.

## Conditional rendering in JSX

When the false branch renders nothing, use `&&` and avoid `condition ? <Component /> : null`. Keep ternaries when both branches render content.

```tsx
{!isAttributeActive && (
  <ActivateAttributeDialogTrigger attribute={attributeQuery.data} />
)}
```

Use a boolean condition. For counts, write `items.length > 0 && …` because `items.length && …` renders a stray `0` for an empty list.

## Author and check

Prefer `type`, named `<Component>Props`, arrow functions, and object arguments for more than two parameters when you own the signature. Preserve framework exports and library callback contracts. Use direct React type imports, React 19 `ref` props, and supported types matching the actual element or event. Prefer precise unions and narrowing over broad casts. Use single quotes except double-quoted JSX attributes.

Use `'use client'` at interactive client boundaries. Keep shared options, domain types and pure mappers usable from both sides where intended. For tables keep data, columns and controlled state stable and consider what should reset on data changes.

Check public imports, downstream consumers and test mocks after moves. Inspect the touched feature for stranded inline props and private exports. Run the relevant workspace typecheck, Biome and focused tests.

Update the relevant guide when a change affects user-visible behavior, a public contract or a non-obvious architectural decision. Use the [documentation and skills checklist](../strict-code-review/references/documentation-and-skills.md) when writing that guidance or introducing a reusable convention.
