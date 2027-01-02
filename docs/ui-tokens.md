# UI Tokens

## Purpose

This project uses Figma variables as the source of truth for design tokens, then maps those tokens into a semantic layer that can be consumed consistently by shadcn components, Base UI primitives, and Tailwind 4 utilities.

The goal is to keep fidelity with the design system without forcing component code to depend directly on raw Figma token names.

## Token Layers

### 1. Raw Figma Tokens

Raw Figma tokens should be stored as `--figma-*` variables.

Examples:

```css
--figma-primary-main: #00a76f;
--figma-grey-500: #919eab;
--figma-radius-1: 8px;
```

These exist to preserve the original design-system values and make it easy to trace a token back to Figma.

### 2. Semantic App Tokens

Raw tokens should be mapped into a semantic token layer before components use them.

Examples:

```css
--primary: var(--figma-primary-main);
--border: var(--figma-grey-20);
--radius: var(--figma-radius-1);
```

This layer is what components should depend on. It gives the app stable, meaningful token names even if the raw Figma variables change later.

### 3. Tailwind Theme Tokens

Semantic tokens should be exposed to Tailwind 4 through `@theme inline`.

Examples:

```css
@theme inline {
  --color-primary: var(--primary);
  --color-border: var(--border);
  --color-background: var(--background);
}
```

This allows utilities like `bg-primary`, `border-border`, and `text-foreground` to stay aligned with the semantic design system.

## How shadcn and Base UI Fit In

Base UI provides accessible primitives and interaction behavior. It does not require a fixed visual design system.

shadcn components are mainly structural component code plus Tailwind classes. Those classes can point at this project’s semantic token layer instead of any default palette.

That means the architecture is:

1. Figma provides raw tokens.
2. The app maps them to semantic tokens.
3. Tailwind exposes those semantic tokens as utilities.
4. shadcn and Base UI components consume those semantic utilities.

## Recommended Rules

- Keep raw Figma tokens in a dedicated `--figma-*` layer.
- Do not use raw `--figma-*` tokens in component code.
- Prefer semantic tokens like `--background`, `--foreground`, `--primary`, `--border`, `--input`, `--ring`, and `--radius`.
- For soft semantic surfaces (`bg-*-16`, `bg-*-12`, `bg-*-8`), pair colored backgrounds with theme-adaptive `text-swap-darker-lighter-*` tokens (and `text-foreground` / `--text-primary` for neutral surfaces) rather than static `--*-dark` tokens, so text stays WCAG AA/AAA accessible in both light and dark themes.
- Keep the semantic layer stable even if raw Figma token names evolve.
- Export semantic tokens to Tailwind through `@theme inline`.
- Preserve shadcn compatibility by keeping the semantic token set that shadcn expects.
- Before adding or changing tokens for `packages/ui`, review `packages/ui/src/styles/globals.css` as the entry point, then the imported token files under `packages/ui/src/styles`.
- Do not invent new semantic or bridged tokens when an existing token already covers the value.

## Radius Guidance

For radius, the semantic shadcn token should be derived from the imported Figma radius scale rather than hardcoded values.

Example:

```css
--radius: var(--radius-1);
--radius-sm: var(--radius-0-5);
--radius-md: var(--radius-0-75);
--radius-lg: var(--radius-1);
--radius-xl: var(--radius-1-5);
```

This keeps the component radius behavior aligned with Figma while preserving shadcn’s expected semantic API.

## Dark Theme

The dark theme reuses the same token layers. Figma dark-mode values override the raw `--figma-*` tokens in the `.dark` block of `tokens-colors.css` (component-level raw tokens in the `.dark` block of `component-tokens.css`, which loads later), and `globals.css` adjusts the few shadcn semantic tokens that differ. Components never branch on the theme themselves.

- The theme is a `dark` class on `<html>`. Keep it there: semantic tokens resolve on `:root`, so a `.dark` class on a nested element does not switch them.
- `color-scheme` follows the class (`light` on `:root`, `dark` on `.dark`), so scrollbars and native form controls match.
- Tailwind `dark:` utilities follow the class through `@custom-variant dark` in `globals.css`.
- The `.dark` block softens the `*-light` and `*-lighter` accent tones by mixing them with grey, because the Minimals tones are too saturated on dark surfaces. Swap tokens pick these tones up, so accent text and the active navigation item stay calmer than in Figma.
- Elevation shadows use `--color-shadow-*`, not `--color-grey-*`. In light both resolve to grey; in dark shadows turn black, while grey shadows would glow around popups.
- For text that must stay readable on both themes, prefer the Figma swap tokens (`text-swap-main-light-*`, `text-swap-dark-light-*`, `text-swap-darker-lighter-*`) over fixed `--*-main` / `--*-dark` / `--*-darker` values, and semantic tokens such as `foreground`, `background`, `popover` or `action-active` over raw grey or white values.

Apps wire it in three places, all from `@ordero/ui`:

1. `ThemeModeScript` in the root layout `<head>`, with `suppressHydrationWarning` on `<html>`. It applies the stored or OS theme before the first paint.
2. `ThemeModeProvider` in `src/app/AppProviders.tsx`. It keeps the class in sync with the stored choice, OS changes and other tabs, and exposes `useThemeMode()`.
3. `ThemeModeToggle` in the app shell top bar.

The preference is `system` by default. The toggle switches to the opposite of the theme on screen; picking the theme that matches the OS clears the stored value (`localStorage` key `theme_mode`), so the app follows the OS again.

## Why This Structure Is Useful

- It keeps the design system traceable back to Figma.
- It avoids coupling component code to literal Figma token names.
- It lets shadcn and Base UI work inside a project-specific design system.
- It makes Tailwind utilities reflect the semantic token model instead of a hardcoded palette.
- It gives the team one place to adjust theming without rewriting components.

## When to Add New Tokens

When importing new variables from Figma:

1. Add them to the raw `--figma-*` layer.
2. Review `packages/ui/src/styles/globals.css` as the entry point, then the imported token files under `packages/ui/src/styles`, to confirm the value is not already covered.
3. Decide whether they need an app-level semantic alias.
4. Expose them to Tailwind only if they need to be used in utility classes.
5. Prefer semantic naming for component usage.

## When to Expose Tokens to Tailwind Utilities

Not every token should become a Tailwind utility.

Use this rule:

- Expose a token through `@theme inline` only if it is reusable across multiple components or clearly improves readability in component code.
- Keep a token as a plain CSS variable if it is highly component-specific or would produce awkward utility names.

### Good Candidates for Tailwind Utilities

- Shared semantic colors such as `--color-primary`, `--color-foreground`, and `--color-border`
- Shared spacing scale tokens
- Shared semantic radius tokens
- Shared typography tokens when they improve ergonomics across multiple components
- Small curated semantic aliases that are likely to be reused in several components

### Better Left as Plain CSS Variables

- Component-internal sizing details such as button icon sizes or textfield adornment offsets
- Tokens that describe implementation details rather than reusable design intent
- Tokens whose generated utility names would be overly specific or hard to read

### Practical Guidance

- Prefer Tailwind utilities for shared semantic tokens.
- Prefer direct CSS variable usage for component-only tokens.
- Do not promote every component token into a Tailwind namespace just because it is technically possible.
- Revisit whether a token should become a Tailwind utility after more components are implemented and real reuse patterns appear.

## Short Version

- Raw Figma tokens for fidelity.
- Semantic tokens for components.
- Tailwind theme variables for ergonomics.
