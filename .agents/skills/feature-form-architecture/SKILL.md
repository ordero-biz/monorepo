---
name: feature-form-architecture
description: Build or refactor TanStack Form workflows in Store and Platform, including form hooks, Zod validation, field and server errors, create and PATCH normalization, editable rows and versioned draft refresh.
---

# Feature forms

Read [forms](../../../docs/forms.md) for the affected behavior. Before implementing or checking backend contracts use [platform-http-requests](../platform-http-requests/SKILL.md). Paths below are relative to the owning app's `src`.

## Choose the shape

| Workflow | Working example |
| --- | --- |
| Simple page | Platform `features/stores/add` or the app's `features/sign-in` |
| Dialog with partial update | Store `features/categories/detail/UpdateCategory` |
| Inline editor | Store `features/products/detail/UpdateProduct` and `ProductDetail/ProductDetailsCard.tsx` |
| Shared create/update editor | Store `features/supplies/{add,detail,shared}` or `features/transfers` |
| Staged setup and review | Store `features/products/add/CreateProduct` |

Use the smallest useful split. A page or dialog owns open state, initial record, focus, post-save navigation, cache work and close/reset timing. Mount a fresh form for a new record or a fresh dialog session. Preserve values on failure. Keep public entrypoints limited to consumers' needs.

- `hooks/use…Form.ts` owns typed defaults, `useForm`, validators, submission, field error mapping and toasts. Return `{ form }` plus only necessary actions and state. Keep static defaults in `constants.ts` and record-to-form mapping in pure helpers. Use fresh dynamic defaults for arrays.
- Form content owns a labelled `<form noValidate>`, prevents default submission, delegates to the hook, and subscribes narrowly to pending and validation state. Keep unrelated buttons non-submitting. Split field groups when dense. Pass controlled values, change, blur, name, invalid and error text to shared controls. Keep TanStack wiring out of `packages/ui`.
- `utils/submitAction.ts` calls the app client helper and adapts request-specific errors. Put pure create mapping or `getUpdateChanges` beside it. The workflow supplies a narrow awaited `onCreated`, `onUpdated` or `onSaved` carrying only what it uses. Avoid forwarding callbacks solely to refetch an already invalidated active query.

## Validate the interaction

For unfamiliar native validation, input behavior or autofill, consult [Modern Web Guidance](../modern-web-guidance/SKILL.md).

For typing lag or edits that revalidate an entire row collection, use [web performance](../web-performance/SKILL.md).

Use feature Zod schemas and typed field validators. Store's `lib/utils/form/validation/message.ts` exposes `getValidationMessage`. Reuse feature `shared/validations.ts` where create and edit share constraints. Keep command-specific checks at the relevant step.

1. For ordinary fields validate on change and reveal after blur or a submit attempt, then correct live. Wire `field.handleBlur` even through wrappers. Set `invalid` and `errorText` from the same message. Pair required-empty and cross-field cases with tests. For dependent values use `onChangeListenTo` or targeted listeners, e.g. destination after changing source.
2. **Store** uses `getFieldSubmitChangeErrorText(field.state.meta, submissionAttempts)` from `@/lib/utils/form/error/field`. Subscribe in rendered content via `form.Subscribe` or `useSelector(form.store, state => state.submissionAttempts)` from `@tanstack/react-store` so Enter works without blur. The helper prioritizes submit and dynamic errors and shields fresh untouched rows after an earlier attempt.
3. **Platform** currently calls its one-argument helper with field metadata. See `features/stores/add/AddStoreForm.tsx` for pairing `onChange` and `onSubmit` validators to expose errors without blur. Check keyboard behavior explicitly. A common migration is still pending in `docs/todos/form-validation.md`.
4. Ensure an invalid submission reveals all applicable errors and sends no request. Supply and surplus use `canSubmitWhenInvalid: true` to let validation run after an earlier invalid change. Product setup/review uses `revalidateLogic()`, `onDynamic` and full-value validation for unmounted variants. Preserve these different mechanisms where needed. For submit-only controls use `getErrorMessage`.
5. On backend failure use `mapApiFormError` (`@/lib/utils/form/error/mapApiFormError`) in `submitAction.ts` to interpret RFC 9457 `ApiError` (`code` + raw `details`) on the client: map `VALIDATION_ERROR` field codes through `fieldNameMap` (e.g. `parentId` to `parentCategory`) and `API_FIELD_ERROR_MESSAGES`, map field-targeted domain conflicts via `codeMap` (suppressing redundant toasts when mapped to fields), and fall back to `getApiErrorMessage` toasts for unmapped errors. In the form hook, call `applyMountedFormErrors(formApi, result.error, (description) => addToast({ description, type: 'error' }))` (which runs `splitMountedFormErrors`, sets `onSubmit` field errors, and promotes unmounted or unrendered field errors to `formError` instead of failing silently). Show backend errors immediately. Preserve unrelated errors when correcting a field.

## Assemble and submit

- Keep form records separate from DTOs. Normalize trimmed text, numeric IDs and selections explicitly. Omit blank optional create fields when supported. For PATCH, compare normalized baseline defaults and submitted values with `getChangedValues` in Store. Use `normalizeOptionalText` where clearing means null. Unchanged empty values and label-only changes produce no write. Send explicit null for a supported clear. Treat status-only changes as real changes.
- Store's `getChangedValues` compares plain objects recursively and returns changed arrays in full. A removed property can become `undefined` and disappear from JSON. Verify the serialized clearing command. Handle empty diffs via `onNoChanges` or an informational toast. Skip network, success effects and invalidation. Keep required identifiers and concurrency fields separate from the diff.
- For multi-intent forms see `features/transfers/shared/TransferEditorForm/hooks/useSubmitTransferForm.ts`. Pass typed `onSubmitMeta` and `form.handleSubmit({ intent })`. Default native submission to the safe action such as draft or review. Guard duplicate activation, set `pendingIntent`, await the full operation and clear in `finally`. Resolve status from intent. Confirm consequential actions where the workflow requires it. Guard read-only state in all submission paths.
- Verify success, failure, no-op, double-click, Enter while focused, correction, cancel/reopen and post-save effects with [workflow tests](../workflow-tests/SKILL.md). Use the local `prepareFormHookTestSetup` for submit-only hooks and real fields for visible validation.

## Specialized paths

- For new high-volume forms or changes to validation, subscriptions, draft loading or row operations, use the [interaction budgets and comparison procedure](../../../docs/form-performance.md). Measure affected actions at realistic sizes. Keep ordinary forms simple.
- [Editable rows](references/editable-rows.md) for large collections, targeted validation before and after submission, cross-row dependencies and indexed error mapping.
- [Versioned draft refresh](references/versioned-refresh.md) for baseline tracking, conflicts and remote finalization.
- [Feature selectors](../feature-selectors/SKILL.md) for paged options and [localization](../localization-formatting/SKILL.md) for numeric input.
- [Entity lifecycle workflows](../entity-lifecycle-workflows/SKILL.md) for status transitions, permanent activation, product setup, document completion and receiving.
