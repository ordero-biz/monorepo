---
name: architecture-review
description: Audit the architecture of an Ordero feature, proposed design or shared package. Assess ownership, dependency direction, reuse, public APIs and consistency with comparable workflows across Store and Platform.
---

# Architecture and pattern review

Use for an architecture assessment. Keep the scope requested and leave code untouched unless asked to implement changes. For a patch focused on bugs use [strict-code-review](../strict-code-review/SKILL.md). Follow [platform-http-requests](../platform-http-requests/SKILL.md) before inspecting backend contracts.

## Establish evidence

- Name the user journey, its entrypoints and the affected apps/packages. For a design proposal separate planned behavior from existing evidence. Read [features](../../../docs/features.md), [package boundaries](../../../docs/packages.md) and the applicable workflow guide.
- Trace one read and one write where present. Record which module owns canonical state, drafts, derived views, validation, normalization, side effects and recovery. Include hydration, URL history and cache refresh when these can recreate state.
- Pick the closest existing workflow by behavior. Compare a second example if proposing a shared abstraction. Good contrasts include Platform stores versus Store tables, category dialogs versus product inline edits, and supply versus transfer conflict policies. Treat intentional differences as evidence. Check actual imports, package exports, tests and business rules before calling a deviation harmful.

## Evaluate the boundaries

For changed rendering boundaries use [Next.js rendering](../nextjs-rendering/SKILL.md). Trace material bundle, waterfall or responsiveness risks with [web performance](../web-performance/SKILL.md). Use [browser agent readiness](../agent-ready-ui/SKILL.md) for proposed agent-facing workflows. Consult [Modern Web Guidance](../modern-web-guidance/SKILL.md) only for unresolved browser constraints.

| Concern | Evidence to look for |
| --- | --- |
| Dependencies | Routes use public feature barrels. Cross-workflow imports respect local entrypoints. Trace re-exports for cycles, client-to-server runtime imports, `lib` depending on feature internals and packages depending on apps. Separate type-only dependencies from bundled code. |
| Contracts | App-specific DTOs stay with helpers, app-wide domain types below features. Browser transport, generic HTTP types, server helpers, localization and shared controls keep independent public APIs. Check consumers in both apps before changing a shared export. |
| State | URL or query data, editable baseline, local edits and pending intent have clear owners. Trace what happens on rerender, record switch, refetch, cancellation, late failure and retry. Look for duplicate providers, parallel query keys, stale closures or a second write path. |
| Reuse | Determine whether adjacent workflows share behavior or just markup. Prefer existing table, selector, action bar, focus and conflict primitives. Keep policy differences local. Flag duplication only when it permits inconsistent behavior or forces coordinated edits. |
| Table ownership | Check [column ownership](../../../docs/data-tables.md#column-ownership). Are business rules embedded in cells or footers? Trace calculations to the feature helper and compare every consumer, including summaries. Check mutation guards at the action boundary even when controls are disabled. |
| Extensibility | Walk a realistic follow-up such as another status, field or list filter. Identify stale consumers, redundant transformations, leaking private types or unsafe casts. Check whether the invariant can be tested at its owner. |
| Delivery | Compare docs, stories, fixtures and behavior tests with the public workflow. Check the changed package's scripts, relevant downstream typechecks and actual user entrypoints. |

## Deliver a decision

Start with the most consequential risks and the specific strengths worth preserving. For each material gap cite a path and line, its comparable precedent, what breaks or becomes costly, and the smallest change that restores ownership. Distinguish a merge blocker, a supported local variation and a follow-up opportunity. Summarize unverified assumptions and targeted checks.

For a formal audit spanning several subsystems, a compact scorecard can help readers compare findings. Use one row per relevant subsystem and concern, with an assessment (aligned, gap or unverified), a source location, and the consequence or missing evidence. Keep merge blockers visible in the prioritized findings.

Use the [documentation and skills checklist](../strict-code-review/references/documentation-and-skills.md) when an architectural decision needs a recorded rationale or changes a reusable project convention.
