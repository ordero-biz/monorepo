# Editing a saved draft during refresh

Compare `apps/store/src/features/supplies/detail/UpdateSupply` and `apps/store/src/features/transfers/detail/UpdateTransfer` with `apps/store/src/lib/components/FormConflictResolver` and [the refresh guide](../../../../docs/forms.md#refreshing-forms-with-unsaved-changes). Use this for versioned editable records.

## Ownership

- The detail query supplies `latest`. Key the editor by record ID. A failed background refresh with cached data must leave edits mounted. The editor controls a saved `baseline` distinct from the live form. Derive defaults, PATCH diff and `expectedVersion` from the same baseline. Never advance just the version to make a stale write succeed.
- Put `FormConflictResolver.Provider` around the editor. Supply `baseline`, `latest`, `onBaselineChange`, a typed `FormConflictPolicy` and a narrow form adapter with `isPristine`, `isSubmitting`, `getValues`, `reset` and `setFieldValue`. Use `useFormRefreshAdapter({ form, pendingIntent, reset })` for TanStack editors. Supply the editor reset callback. Suppress validation and listeners while replaying merged changes. Put `ReviewButton` in the actions and honor `useContext()?.isReadOnly` on buttons, confirmations and form submit.
- Configure `conflictPolicy.ts` with version, defaults, merge, notices, optional read-only predicate and complex field renderers. Keep the reusable resolver independent of resource names and request logic.
- In Store draft submit hooks, use `isVersionConflict(result, nonVersionConflictCodes)` from `@/lib/utils/apiError` to detect a failed save with a version-conflict HTTP `409` while excluding `DATA_INTEGRITY_VIOLATION` and feature-specific non-version `409` domain error codes (such as duplicate document numbers, empty-entry completion blocks, or duplicate entries in request) so domain validation conflicts do not trigger unnecessary detail refetches. Await the workflow's `onVersionConflict` callback for version conflicts and return the original failure for normal error handling. The workflow invalidates the exact detail query for the edited record. Keep the accepted baseline and local edits until the resolver processes the refreshed record.

## Check transitions

| Event | Expected behavior |
| --- | --- |
| Older/equal revision or submitting | Avoid resetting the form. Reassess after a pending write settles. |
| Newer and pristine | Reset to saved defaults and advance baseline together. |
| Newer and dirty | Preserve edits, offer review, allow dismissal and reopening. Do not silently overwrite either side. |
| New revision during review | Recompute against latest, discard obsolete choices and require all current conflicts to be resolved. |
| Apply review | Reset to latest defaults, replay only merged differences as edits, advance baseline. Apply sends no write. |
| Finalized or started elsewhere | Preserve dirty work for inspection and block stale submission. Use the resource's read-only state. |
| Successful save | Seed authoritative detail without replacing a newer cached version, update affected keys, reset to saved values and advance baseline. |
| Failed save | Preserve edits and baseline. Surface the failure and let the user review or retry. |
| Save returns `409` before a newer revision is loaded | Refetch the detail while the save is pending. Offer review when a newer draft arrives, then verify the next PATCH uses the accepted version and retains local changes. Use the read-only notice if the record moved out of draft. |

Use `lib/utils/form/comparison/mergeFormValues.ts` for a three-way comparison. Define per-field normalization, labels and readable descriptions. Ignore option labels and UI IDs for equality. Preserve unfinished rows in refresh comparisons even when serialization omits blanks. Use `mergeAddedFormEntries` for pure local additions with unchanged original rows. Otherwise resolve conflicting collections as a whole where required. Reuse `createFormEntriesRenderer` and `FormEntriesComparison` for rich comparisons.

For transfers keep source and its stock lines together when competing edits involve different sources. See `utils/mergeTransferChanges.ts`. Never graft one warehouse's products onto another. Verify both choices, subsequent PATCH version, dirty state, second remote revision, remote finalization and record switches. See `apps/store/e2e/SupplyRefresh.spec.ts` and `TransferRefresh.spec.ts`.
