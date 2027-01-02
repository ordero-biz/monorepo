---
name: web-performance
description: Diagnose Core Web Vitals (LCP, INP, CLS), slow first renders, delayed interactions, layout shifts or concrete performance risks in data-heavy UI. Use for performance work and specific review concerns. Skip routine feature changes.
---

# Web performance

Start with one route, real user action and symptom. Identify the relevant state, device, data volume and cache conditions. Separate full document loads from client navigation. A slow route transition is worth investigating even when it has no separate page-load metric.

## Choose the evidence

Use [Core Web Vitals](https://web.dev/articles/vitals) field data at the 75th percentile, evaluated separately for mobile and desktop. All three must meet the good thresholds to claim a pass. For authenticated pages without sufficient field data, report the gap. Never infer a field score from source, a single trace or a Lighthouse score.

| Metric and good threshold | Investigate | Possible response |
| --- | --- | --- |
| Largest Contentful Paint (LCP) ≤ 2.5 s | Identify the actual largest element. Separate server delay, resource discovery, download and render delay. Is the list waiting on unrelated requests? | Check [server rendering](../nextjs-rendering/SKILL.md), font delivery and image priority. Avoid lazy loading the LCP image or preloading every candidate. |
| Interaction to Next Paint (INP) ≤ 200 ms | Trace input delay, event processing and presentation delay. Try typing in a large selector, editing one row or selecting all. Look for whole-form validation, repeated sorting, synchronous layout and large React commits. | Limit subscriptions and recomputation to affected rows. Give immediate feedback and defer independent work. Measure network completion separately. |
| Cumulative Layout Shift (CLS) ≤ 0.1 | Find unexpected shifts through loading, hydration, font swaps, late errors and action bar changes. Identify the cause above a moving element. Inspect shifts excluded after recent input before attributing them to CLS. | Reserve media dimensions and match skeleton geometry. Check localized content, wrapping, keyboard focus and zoom after any layout fix. |

For form interactions, use the [form performance guide](../../../docs/form-performance.md) for action budgets, paired production measurements and virtualization criteria. For large collections, measure the correction and the next keystroke separately after a failed submit. Check validator work across all rows even when mounted row counts stay flat. During static review use existing evidence.

## Investigate selectively

- In review, trace the changed path statically. Explain the plausible cost, trigger and missing evidence. Skip automatic profiling, TypeScript, Biome and tests. Never label a suspected bottleneck a measured regression.
- For requested diagnosis, use available field data or record the affected interaction in a production build with browser performance tools. Compare repeated runs under matching conditions before and after one focused change. Lighthouse load tests alone cannot measure real user INP. Keep sensitive records out of traces and reports.
- For an unresolved mechanism, use [Modern Web Guidance](../modern-web-guidance/SKILL.md) once. Choose the narrowest relevant guide, such as `optimize-image-priority`, `identify-inp-causes`, `break-up-long-tasks` or `interactions-in-complex-layouts`. Use `performance` for broad audits. Preserve DOM semantics, focus, validation and draft state when deferring or virtualizing UI.
- Report the action, evidence source, conditions, likely cause, proposed change and how to verify it. Use the [documentation and skills checklist](../strict-code-review/references/documentation-and-skills.md) when a performance decision establishes a reusable constraint or needs a recorded rationale.
