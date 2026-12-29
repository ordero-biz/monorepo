---
name: accessibility-focus
description: Implement or review initial focus, invalid-field priority and trigger focus restoration in Store editors. Reuse the Store focus hooks and preserve their lifecycle.
---

# Accessibility Focus

The hooks and their tests live in `apps/store/src/lib/hooks/accessibility`. See
[Accessibility Focus Hooks](../../../docs/accessibility-focus.md) for API details,
integration examples and test commands. Use [web-accessibility](../web-accessibility/SKILL.md)
when the change also affects widget semantics, keyboard navigation or focus containment.

## Choose the owner

- For a newly mounted inline editor, use `useInitialFocus()` on its wrapper.
  Use `{ preferInvalid: true }` when initial field errors should take priority.
- For returning to a trigger, use `useRestoreFocus(isOpen)` in the workflow
  component that stays mounted, and attach its returned ref to the trigger.
- If a shared dialog or popover already manages focus, use that component's
  focus API. Do not add competing focus effects.

## Preserve the lifecycle

- Mount the initial-focus hook with its controls. It schedules a single scan;
  it does not observe delayed content or respond to CSS visibility toggles.
  Keep `preferInvalid` stable during an editing session unless refocusing is
  intentional.
- Let rendered `aria-invalid` attributes identify rejected controls or groups.
  Keep field names, validation, error storage, and editor-opening decisions in
  the feature workflow. Do not rebuild a field-specific ref list.
- Keep the restoration owner mounted across open and closed states. Render
  the trigger in the commit that closes the editor; a missing target is a
  no-op. Use this hook for a known return target, not navigation or focus traps.
- Import through `@/lib/hooks/accessibility/useInitialFocus` or
  `@/lib/hooks/accessibility/useRestoreFocus` in the store app. Other apps must
  not import store internals; assess a shared package if reuse is needed.

## Validate the user-visible result

In static review, trace when the hook owner, controls and return target are
mounted. Flag any behavior that depends on browser visibility or portals.

When implementing a change, run focused tests and typecheck. Cover the affected
behavior with role/name queries and focus assertions. Wait for the animation
frame when testing initial focus. Use browser coverage when CSS visibility,
overlays or portals determine the result. Update the hook documentation when its
public behavior changes.
