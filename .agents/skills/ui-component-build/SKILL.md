---
name: ui-component-build
description: Create, scaffold or change shared @ordero/ui components in packages/ui, including shadcn, Base UI wrappers, compound APIs, Storybook stories and accessibility tests.
---

# Shared UI components

Start with [UI components](../../../docs/ui-components.md) and the nearest public component in `packages/ui/src/components`. Keep app-specific workflows, fetching, Next links and TanStack Form adapters in their app. Use callbacks or renderers where a shared component needs app integration, as in `Breadcrumbs`.

## Implement the public contract

When choosing a native HTML alternative or designing a new interactive primitive, consult [Modern Web Guidance](../modern-web-guidance/SKILL.md).

Use [web performance](../web-performance/SKILL.md) for expensive rendering or motion and [browser agent readiness](../agent-ready-ui/SKILL.md) for ambiguous controls in automated workflows.

Use [web-accessibility](../web-accessibility/SKILL.md) to choose the semantic and keyboard pattern before defining props. Check the rendered states and the interaction in context.

1. Reuse existing controls or a suitable Base UI primitive. Preserve native semantics and keyboard interaction. For shadcn scaffolding when useful, the repo root command is `pnpm shadcn:add <component-token>`. Review generator changes and adapt the result to the local API, tokens and folder layout. A generator is optional.
2. In `packages/ui/src/components/<Name>` colocate `<Name>.tsx`, `types.ts`, `index.ts` and `<Name>.test.tsx`. Use relative imports inside, `@/ui/…` for sibling components and library modules. Export through `packages/ui/src/index.ts`. Keep public props explicit. Prefer supported variants to a general consumer `className` escape hatch. Preserve typed renderer arguments, React 19 refs and the intended ARIA/event props.
3. Single controls such as `Button` export directly. Compound controls like `PageHeader` and `ContextualActionBar` export named implementations, map them to `Root` and public parts in `index.parts.ts`, then `export * as Name from './index.parts'` in `index.ts`. Export the namespace and public types from the package. Retain callable shorthand only for compatibility.
4. Follow [UI styling](../ui-routine-conventions/SKILL.md). Use `cn` and, for variant combinations, `cva` as appropriate. For tables read [data tables](../../../docs/data-tables.md). For numerical controls check [localization](../../../docs/localization.md) and ensure stories and consumers provide context.

## Prove consumer behavior

- Document the public API in `packages/ui/stories/<Name>.stories.tsx`. Use `StoryObj<typeof meta>` and exported unions with `satisfies readonly …[]` for variant sets. Cover default, meaningful variants, disabled, invalid, helper and adornment states as applicable. Use compound components as consumers do.
- Test the boundary that owns the behavior. `Input` handles primitive ARIA wiring, `TextField` owns labels and helper/error presentation and composed wrappers own their extra interactions. Use [workflow-tests](../workflow-tests/SKILL.md) for provider setup and [accessibility checks](../ui-routine-conventions/references/accessibility-testing.md) for Storybook.
- Run `pnpm --dir packages/ui format`, `pnpm --dir packages/ui typecheck` and focused `pnpm --dir packages/ui test src/components/<Name>`. For changed story states or accessibility run `pnpm --dir packages/ui test:storybook` and inspect both themes. Verify public exports and affected app consumers.
