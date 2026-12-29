# Turn an interactive reproduction into a test

Start from the app's existing spec and fixtures. Run `snapshot` after each meaningful transition. Use `generate-locator <ref> --raw` to inspect the locator for the current target. Prefer a role with an accessible name, scope repeated controls to a named dialog, row or region, and use `getByLabel` for password inputs.

Replace temporary snapshot refs and generated literal test data with stable locators and fixture values. Assert the user-visible state before and after the action. A click alone does not prove the outcome.

For example, in the Store supply refresh fixture, open the editor and arrange a remote revision before checking the notice.

```ts
const notice = page.getByRole('dialog', { name: 'Supply changed', exact: true });
await expect(notice).toBeVisible();
await notice.getByRole('button', { name: 'Review updates' }).click();
await expect(page.getByRole('dialog', { name: 'Review updates', exact: true })).toBeVisible();
await expect(notice).toHaveCount(0);
```

See `apps/store/e2e/SupplyRefresh.spec.ts` for setup and [workflow tests](../../workflow-tests/SKILL.md) for request waits and SSR fixtures. Run the spec in isolation and verify it catches the original failure.
