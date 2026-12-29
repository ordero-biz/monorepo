---
name: web-accessibility
description: Build, review and fix accessible web pages, forms and interactive components. Use for UI changes affecting semantics, keyboard or touch, focus, assistive technology, contrast, responsive layout or motion, and for WCAG, ARIA and a11y audits.
---

# Web accessibility

Use **WCAG 2.2 Level AA** (all A and AA criteria) as the default engineering target unless the task specifies another target. Apply it across frameworks, apps and shared components. Follow the user's scope. An implementation task needs accessible behavior and regression checks. A review needs evidence and a proposed correction.

## Pick the right authority

- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) defines outcomes and exceptions. Use the [WAI Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/) for techniques. For a full audit work through [all A and AA criteria](references/wcag-checks.md). For a focused change read only the relevant sections.
- Use native HTML first. Check [ARIA in HTML](https://www.w3.org/TR/html-aria/) and [WAI-ARIA](https://www.w3.org/TR/wai-aria/) for permitted roles, states and properties. Use the [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/patterns/) for widget behavior. APG examples are informative. Verify actual browser and assistive technology behavior.
- Distinguish WCAG failures from usability recommendations, AAA improvements and project conventions. When a requirement is uncertain, verify its exact scope and exceptions in the standard.

## Build the experience

1. Identify who performs the task, its entry point and how they know it succeeded. Trace keyboard-only, touch, zoom and screen reader use through loading, populated, empty, error, disabled and completion states that exist. Include dynamically inserted content and portals.
2. Use meaningful structure, reading order, visible labels and descriptive actions. Inspect the computed accessible name, role, description, value and changing states. A role alone adds no interaction. Keep the visible label in the accessible name for voice control.
3. Choose the [interaction pattern](references/interactions.md) before composing complex controls. Plan focus on entry, dismissal, validation, navigation and removal. Keep feedback perceivable without unexpected focus moves. Give users a way to recover.
4. Check contrast, zoom, text spacing, reflow, motion and target sizes in the rendered layout. Test actual themes, long labels, narrow viewports and fixed headers or action bars. Fix shared defects at their owner and verify callers still work.

## Verify and report

In a static review, use source evidence and identify the rendered checks needed to confirm any unresolved behavior. For implementation or runtime verification, choose checks that cover the affected interaction.

- Assert user-observable behavior through role/name queries and keyboard actions. Exercise the full path forward and backward, including escape, error recovery and return focus where applicable. Inspect rendered HTML and the accessibility tree.
- Scan representative **rendered states** with available tools such as axe-core. Open menus, dialogs and errors before scanning them. Include portalled content. Investigate incomplete results and exclusions. An empty violations list only describes the checks and states run.
- Manually check keyboard reachability, visible focus, zoom, touch and assistive technology where available. For example, use NVDA with Firefox or Chrome, VoiceOver with Safari, or TalkBack with Chrome. Check what is announced and in what order. If unavailable, give the remaining test steps and mark them unverified. An accessibility snapshot cannot establish actual speech output.
- For findings give location, affected task, reproduction, user impact, evidence, applicable criterion and level, smallest fix and a retest. Separate confirmed barriers from suspected ones. Name the pages, states, environments and tools actually checked. Link the relevant criterion when reporting failures.
- For formal assessments follow [W3C evaluation guidance](https://www.w3.org/WAI/test-evaluate/) and [conformance requirements](https://www.w3.org/TR/WCAG22/#conformance-reqs). Cover whole pages, responsive variants and complete processes. Record exceptions, accessibility support and non-interference. Never claim site-wide conformance from a code review, sampled components or automated results.

## In this repository

For browser agent audits, use [agent-ready UI](../agent-ready-ui/SKILL.md) to assess end-to-end task completion separately from WCAG conformance.

For uncertain browser behavior affecting semantics or assistive technology, supplement the standards above with [Modern Web Guidance](../modern-web-guidance/SKILL.md).

For Store editor hook changes use [accessibility-focus](../accessibility-focus/SKILL.md). Retain built-in focus management in shared dialogs.

When adding automated coverage, use [workflow tests](../workflow-tests/SKILL.md) for setup and [Storybook accessibility checks](../ui-routine-conventions/references/accessibility-testing.md) for shared UI. Inspect story overrides and test routed composition separately.

Use the [documentation and skills checklist](../strict-code-review/references/documentation-and-skills.md) when a change affects a documented interaction or establishes a reusable accessibility pattern.
