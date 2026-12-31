---
name: strict-code-review
description: Review an Ordero diff, PR or feature for concrete bugs, missed requirements, regressions, unsafe assumptions and documentation gaps. Check workflow conformance and whether new patterns require skill updates.
---

# Strict code review

Use static review by default. Skip TypeScript typechecks, Biome, test runs and test coverage audits unless the user explicitly requests them. Apply this rule even when linked skills recommend those checks.

Review only unless asked to fix issues. Start with the requested change, user story and acceptance criteria. For a design or dependency audit use [architecture-review](../architecture-review/SKILL.md). For backend calls, paths, parameters or DTOs, follow the [live OpenAPI procedure](../platform-http-requests/SKILL.md) before checking them.

## Establish the comparison

1. Identify the requested scope. For local changes inspect `git status --short`, `git diff`, `git diff --cached` and relevant untracked files. For a branch use the requested base and merge base. For a named workflow include its current implementation. Keep existing unrelated issues separate from regressions.
2. Trace the user action through the actual entrypoint, state owner, data boundary, response and next visible screen. Compare the implementation with the requirement. Inspect directly affected callers, exports and adjacent workflows for missing branches.
3. Select scenarios that the diff can affect. Open a linked guide when its project-specific details are needed to answer a review question. Use accepted docs and neighboring implementations as evidence. Distinguish current behavior, product requirements and deferred work in `docs/todos`. A similar file may contain the same bug. A documented discrepancy can be a risk without proving runtime failure.
4. Give a concrete input, sequence and observable consequence. Check guards, defaults and key prefixes that might invalidate the claim.

## Trace the affected branches in code

Only when a concrete finding depends on uncertain browser behavior, consult [Modern Web Guidance](../modern-web-guidance/SKILL.md).

For a specific issue, use only the relevant [rendering](../nextjs-rendering/SKILL.md), [performance](../web-performance/SKILL.md) or [browser agent](../agent-ready-ui/SKILL.md) guidance. Keep these checks static. Skip routine audits, profiling and browser runs.

Only for changes affecting form subscriptions, validation, draft loading or table rendering and mutations, check for work that scales with every field or row. For large collections, trace one edit before and after a failed submit. Flag per-keystroke collection validation, missed dependent errors or incomplete submit checks. Compare available PR medians for initial typing, invalid submit, correction and the next keystroke with the base and [form budgets](../../../docs/form-performance.md#interaction-budgets). For virtualization, check the cutoff rationale, keyboard access and offscreen error recovery. Describe missing evidence separately from verified regressions. Skip raw traces by default.

For Store editor changes limited to initial focus, invalid-field priority or trigger restoration, use [accessibility-focus](../accessibility-focus/SKILL.md). Use [web-accessibility](../web-accessibility/SKILL.md) when the finding depends on broader interaction, semantics, visual accessibility or WCAG criteria. Distinguish verified failures, advisory improvements and behavior that needs browser or assistive technology testing.

| Area | Questions to resolve |
| --- | --- |
| [Backend](../platform-http-requests/SKILL.md) | Do wire method, body, arrays, omitted/null fields, precision and returned entity match the live schema? Is an unsuccessful result treated as data? Does a rejected token differ from a transient error? |
| [Server state](../platform-http-requests/references/cache-impact.md) | Does SSR use the browser's exact input and a request-local client? After a warm-cache write, check both relationship owners, selectors, child collections, stock, totals and summaries. Can a late response overwrite a newer revision? |
| [Lists](../feature-list-pages/SKILL.md) | Check loading, retry and empty collections. For paged tables trace URL page 2 through API and table, then change size, filter or mode and navigate Back. Test last-row deletion, stale metadata, manual sort, stable IDs, selection across pages, cancel and failed bulk action. |
| [Forms](../feature-form-architecture/SKILL.md) | Try Enter before blur, blocked submit, rapid repeat, correction and reopen. Check dependent validation, submit precedence, omitted versus cleared PATCH and no-op. Are unmounted or newly added fields handled? |
| [Rows](../feature-form-architecture/references/editable-rows.md) and [selectors](../feature-selectors/SKILL.md) | Put a blank row before an invalid one. Trace the submitted index to its current client ID. Change parent, remove a row, reload option labels or open a stale review. Can the wrong record be selected or updated? |
| [Draft refresh](../feature-form-architecture/references/versioned-refresh.md) | Edit locally, receive a new version, dismiss, reopen, change again remotely, then apply or save. Verify baseline, version, conflict choices and all read-only submission paths. |
| [Lifecycle](../entity-lifecycle-workflows/SKILL.md) | Check every status against the right entity. Does a 2xx with unchanged status still trigger success? Can cancel commit a local choice or roll back an independent activation? Does a draft affect stock? After detail deletion, verify the success handler uses `router.replace` so browser Back skips the deleted detail entry. |
| [Page layout](../feature-page-layout/SKILL.md) | Check route reachability, current crumb, keyboard labels, trigger restoration, selection versus editor commands, and the last field behind a fixed bar at narrow widths. |
| [Formatting](../localization-formatting/SKILL.md) | Check both supported locales, zero versus empty, fractional inputs, SSR time reference and serialized numeric values. |
| [Shared UI](../ui-component-build/SKILL.md) and [tokens](../ui-routine-conventions/SKILL.md) | Check package exports and affected apps, retained ARIA props, keyboard behavior, theme contrast, semantic token mapping and story coverage. |

When a change raises an ownership or convention question, consult the [TypeScript and React conventions](../ts-react-conventions/SKILL.md). Trace the affected imports, public exports or state owners to establish the consequence.

## Report

Lead with findings ordered by impact. Use **P1** for important broken paths, data loss or isolation failures, **P2** for consequential regressions or architectural risks, **P3** for smaller actionable defects. Anchor each to the narrowest file and line range, ideally changed lines. Include the trigger, demonstrated effect, expected behavior and a focused correction.

Group symptoms of one cause. Avoid preference-only remarks and speculative failures. After findings, list unresolved contract or product questions and residual risk. If there are no findings, say so and name the scope. Omit routine notices about skipped checks.

Use the [documentation and skills checklist](references/documentation-and-skills.md) when the change affects user-visible behavior, a public contract, a non-obvious architectural decision or a reusable project convention. Report actionable gaps.
