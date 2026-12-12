# Module documentation and skill maintenance

## Document changes that readers need to know

Update the relevant guide when user-visible behavior, a public contract or a non-obvious architectural decision changes. An internal refactor that preserves all three can skip documentation. Prefer the existing workflow or contract guide. Create and index a guide when the topic needs one and has no suitable home. For product workflows follow the [feature documentation conventions](../../../../docs/features.md#product-behavior-documentation).

Write for someone supporting the module or extending it for the first time. Cover the following where applicable.

- Explain the purpose, domain terms, actors, permissions and relationships between records.
- Walk through user flows from entry to outcome. Include prerequisites, important states, validation, cancellation, failures, recovery and visible side effects.
- Explain accepted business rules, UX decisions, rationale and trade-offs. Separate open questions and planned work from shipped behavior. Flag missing rationale instead of inventing it.
- Describe data sources, state ownership, dependencies and constraints that a future change must preserve. Link to the implementation, relevant technical guides and behavior tests.
- Give support staff concrete symptoms, checks and recovery steps for likely problems. Include known limitations and how to verify a fix.

## Assess skill impact

When a change establishes or revises a reusable project convention, check whether the relevant skill would guide the next implementation correctly.

- If guidance is missing or outdated, identify the exact skill or reference and propose the reusable rule, its scope and any exceptions. Consider a new skill only for a recurring workflow without a suitable home.
- Keep workflow-specific rules in the relevant domain guide.

## Report actionable gaps

Compare the affected guidance with the implementation. For a gap that would mislead a user or maintainer, identify the guide or skill, the consequence and the correction. For a design proposal, describe any guidance needed on adoption.
