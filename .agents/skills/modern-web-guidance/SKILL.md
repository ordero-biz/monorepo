---
name: modern-web-guidance
description: Consult Google’s Modern Web Guidance for new or uncertain web platform behavior, browser compatibility, native HTML interactions, CSS features or Core Web Vitals. Skip routine changes using established patterns and ordinary reviews.
---

# Modern Web Guidance

Use this skill when the answer could change an implementation or resolve a specific review concern. Examples include designing a responsive table, choosing a native dialog fallback or investigating poor LCP. Skip routine CRUD, API calls, translations, business rules, refactors and reuse of established controls. Honor explicit requests for guidance.

## Select a guide

1. Identify the browser capability in question. Reuse guidance already retrieved for the same decision. From the repository root, search the pinned CLI with a short English phrase. Omit project names, code and user data.

   ```sh
   pnpm exec modern-web-guidance search "responsive data table"
   ```

2. Compare the returned descriptions with the question. Pick the closest matching ID. If none fit, try one concrete synonym, then stop if still unrelated. Fetch only relevant guides. Use comma-separated IDs for distinct issues when necessary.

   ```sh
   pnpm exec modern-web-guidance retrieve responsive-table
   ```

3. Check the recommendation against the project's browser targets, shared controls, tokens and accessibility requirements. Explain any material conflict or needed fallback. Use [web accessibility](../web-accessibility/SKILL.md) for WCAG decisions. A guide alone cannot confirm a runtime defect.

Keep reviews static. Skip broad scans, plugin installation and automatic fixes. If the CLI is unavailable, continue with local evidence and flag any material uncertainty. Mention [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance) when it influenced the result.
