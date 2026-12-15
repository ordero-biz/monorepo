---
name: agent-ready-ui
description: Make web workflows discoverable and operable by browser agents. Use for agent readiness audits, ambiguous controls or outcomes in browser automation, and explicit WebMCP design requests. Skip coding-agent setup and routine CRUD.
---

# Browser agent readiness

Choose a representative task and state the actor, permissions, intended record and observable result. Start with [accessible web interactions](../web-accessibility/SKILL.md). Preserve human usability and localization. Never create hidden instructions, agent-only bypasses or extra access to private data.

## Walk the task

1. **Orient.** Check page title, headings, landmarks, current breadcrumb and relevant filters. Use stable navigable URLs where supported. After reload or Back, verify which record and state are visible.
2. **Identify the target.** Inspect native roles, accessible names, states and relationships. Associate row actions with a distinguishable record, even with duplicate display names. Use column headers, visible labels and contextual descriptions. Avoid coordinate, icon, CSS class or test-ID dependence.
3. **Act.** Expose required fields, units, allowed formats and validation errors. Verify dialog names, keyboard operation, cancel and focus restoration. Make Draft, Active, unavailable and selected states understandable without color or hover.
4. **Observe.** Distinguish loading, empty, blocked, error and completed states. Announce relevant changes without flooding live regions. Confirm the resulting record and status after a mutation. A closed dialog or vanished spinner alone proves little.
5. **Recover.** Trace invalid input, stale records, permission changes and interrupted saves. Preserve edits where intended. When the outcome is uncertain, recheck state before retrying. Keep authorization, duplicate-submission guards and required confirmation for consequential actions.

For example, on a paginated list with two similarly named drafts, can a browser agent identify the intended row, open its dialog, verify scope, cancel and return to that row? Use a reversible path or an isolated fixture. Never perform real business mutations just to prove readiness.

## Choose verification depth

For a static review, cite the exact ambiguous step and likely consequence. For requested browser verification, use [Playwright](../playwright-cli/SKILL.md) to inspect the accessibility tree and follow role/name locators. Treat [Lighthouse Agentic Browsing](https://developer.chrome.com/blog/agent-ready-toolkit/) as optional diagnostic evidence. Passing an audit cannot establish task completion or WCAG conformance. Report what was observed, what remains unverified and the smallest fix. Use the [documentation and skills checklist](../strict-code-review/references/documentation-and-skills.md) when a workflow or reusable interaction convention changes.

## Explicit WebMCP work

Consider exposing browser tools only when requested. Check current browser support and project approval for experimental APIs. Use [Modern Web Guidance](../modern-web-guidance/SKILL.md) to select `webmcp`, `agentic-forms` or `agentic-javascript-tools`. Respect any CLI feature gate and leave opt-ins unchanged unless authorized.

Keep a functional standard HTML path. Define a narrow purpose, validated inputs, minimal outputs and clear errors. Treat page content and tool arguments as untrusted. Enforce permissions on the server and preserve user control over consequential actions. Document the threat model, fallback and recovery before rollout.
