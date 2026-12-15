---
name: resolve-merge-conflicts
description: Resolve Git conflicts during a merge, pull, rebase or cherry-pick while preserving the intended changes from both the receiving branch and the incoming work. Use for unmerged paths, conflict markers and requests to reconcile divergent edits.
---

# Resolve merge conflicts

Preserve both branches' intended behavior, including deliberate removals, and any independent local edits. Never choose a branch wholesale or blindly concatenate both blocks. A clean Git index alone cannot prove that both changes survived.

## Identify the two sides

1. From the repository root run `git status`, `git diff --name-only --diff-filter=U` and `git ls-files -u`. Record the operation, affected paths, existing staged and unstaged changes, and any manual resolutions already in progress. Respect the requested scope. If there is no active conflict, check for supplied markers or an already staged resolution before taking action. Do not start or restart an operation without authorization.
2. For a normal merge, `HEAD` is the receiving tip and `MERGE_HEAD` is the incoming tip. For a rebase, stage 2 is the new base plus work already replayed and stage 3 is the commit being replayed (`REBASE_HEAD`). For a cherry-pick, inspect `CHERRY_PICK_HEAD`. Confirm identities from Git before interpreting “ours” and “theirs”.
3. Before staging, inspect `git diff --cc` and the index versions with `git show ':1:path'` (base), `git show ':2:path'` and `git show ':3:path'`. Substitute the actual repository-relative path. Some stages are absent for additions, deletions or renames. Follow the paths and blob IDs in `git ls-files -u`. Compare the working file too, since it can contain edits absent from all three stages.

## Reconcile each change

- Compare each side against the base. State what each side added, changed or intentionally removed. Check relevant history, callers, documentation and tests when intent is unclear. Inspect nearby automatically merged code for incompatible assumptions.
- Integrate independent changes once. For overlapping changes, preserve both effects in the resulting design. For example, if the receiving branch renames a save handler and the incoming branch adds a validation guard, carry the guard into the renamed handler and preserve its callers. Check both accepted and rejected submissions.
- For add/add, combine distinct responsibilities and reconcile duplicate names. For rename/edit, port edits to the intended destination and update references. For delete/modify, look for a replacement and carry meaningful edits there. Avoid resurrecting obsolete files or discarding edits by default.
- Resolve source files and manifests before regenerating derived files with the project's pinned tools. Check for unrelated dependency churn. Preserve independent tests, translations, documentation, file modes and public exports. For binary content use an appropriate merge tool or request a decision.
- If outcomes are genuinely incompatible, explain the specific trade-off and ask a focused question. Leave the disputed path unmerged, preserve both versions and continue independent resolutions. Avoid blanket checkout, reset, clean, stash or abort operations.

## Verify before finishing

1. Check the complete result against each side's intended changes, including affected consumers. Look for leftover conflict markers, duplicated logic, lost guards and stale references. Use focused verification for both behaviors where feasible. For review-only requests, inspect and report without editing, staging or running checks outside the requested scope.
2. Stage only fully resolved paths with `git --literal-pathspecs add -- 'path'` or an intentional confirmed deletion with `git --literal-pathspecs rm -- 'path'`. If staging would include unrelated local edits, preserve them and leave that path unstaged until they can be separated safely.
3. Compare the staged result against both tips. For a normal merge use `git diff --cached HEAD -- 'path'` and `git diff --cached MERGE_HEAD -- 'path'` with literal pathspecs where needed. For a replay, compare with the recorded versions and the original commit's delta. Account for differences in both directions.
4. Run `git diff --cached --check`, `git ls-files -u` and `git status`. Report what survived from each branch, verification performed, unresolved decisions and the operation's current state. Distinguish pre-existing issues. Only commit, continue a sequence or push when the requested scope includes that action.
