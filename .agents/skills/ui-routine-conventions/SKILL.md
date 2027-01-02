---
name: ui-routine-conventions
description: Apply Ordero UI tokens, Figma mappings, Tailwind theme exposure, responsive layout, field styling and accessible composition across apps and packages.
---

# UI styling and composition

## Resolve a design value

Start at `packages/ui/src/styles/globals.css`, inspect the imported token files and `component-tokens.css`, then check [UI tokens](../../../docs/ui-tokens.md). Follow the existing chain from Figma variables through semantic aliases to Tailwind utilities.

- Keep raw design values in `--figma-*`. Reuse semantic tokens such as `--primary`, `--border`, `--background` and `--radius`. Prefer existing mapped spacing, shadows, typography, radii and control sizes. Check the value and intent before introducing a new mapping. Avoid hard-coded approximations or adding one-off globals.
- Expose shared semantic tokens through `@theme inline` when a readable utility benefits multiple components. Reference component-specific CSS variables directly when appropriate. Keep component selectors and animations in local `styles.css` imported by that component.
- Every color must work in light and dark themes, which switch through the `dark` class on `<html>` (see [Dark Theme](../../../docs/ui-tokens.md#dark-theme)). For colored text use the swap tokens (`text-swap-main-light-*`, `text-swap-dark-light-*`, `text-swap-darker-lighter-*`) instead of fixed `--*-main`, `--*-dark` or `--*-darker` values. For neutral text and surfaces use semantic tokens such as `foreground`, `background`, `popover`, `action-active` or `--global-inherit-*` instead of raw grey or white values. Keep fixed white or grey text only on surfaces that stay colored in both themes, such as filled status chips.
- For soft tinted surfaces check foreground contrast in both themes. Use `Card.Root` color and variant for tinted or outlined cards. Explain status in text, including any warning row tone.
- Keep literal viewport switch points for media queries separate from `--layout-container-*` shell widths. Preserve design spacing across breakpoints unless the responsive design calls for changes. Check wrapping, overflow and keyboard reachability at narrow widths.
- For controls compose existing inputs or reuse `packages/ui/src/lib/fieldStyles.ts` for shared heights, frame, padding, variant and interactive states. Check Tailwind scanning in both `packages/ui/styles/globals.css` and `packages/ui/.storybook/preview.css` when moving classes.

## Compose at the right layer

For new CSS features, responsive layouts or motion with uncertain support, consult [Modern Web Guidance](../modern-web-guidance/SKILL.md).

Apply [web-accessibility](../web-accessibility/SKILL.md) when designing or changing semantics, interaction, layout or visual states. Check the affected WCAG criteria as you build.

Use semantic landmarks, links and buttons. Give icon controls accessible names. Use the existing `FieldLabel` with the correct Base UI field context or native label association. Keep required indicators, helper/error associations, disabled state and keyboard behavior intact when wrapping controls. Let the primitive own focus inside a dialog. For Store inline editors see [accessibility-focus](../accessibility-focus/SKILL.md).

Build new reusable controls with [ui-component-build](../ui-component-build/SKILL.md). Follow [feature-page-layout](../feature-page-layout/SKILL.md) for app shell positioning and navigation. For validation use [workflow-tests](../workflow-tests/SKILL.md), the [setup example](references/prepare-setup-example.md) and [accessibility testing](references/accessibility-testing.md). Check visual states in a browser when CSS or layout determines correctness.
