import { draftSurplus, expect, surplusApiPath, test } from './fixtures/surplus';

test.use({ viewport: { width: 1440, height: 900 } });

test('CreateSurplus preserves edits, focus and selection across the virtualization cutoff', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto('/warehouse/surpluses/add');
  const table = page.getByRole('table', { name: 'Surplus entries' });
  const add = page.getByRole('button', { name: '+ Add another product' });
  const control = (label: string, row: number) =>
    table.getByLabel(`${label} for row ${row}`, { exact: true });
  for (let row = 1; row <= 30; row++) {
    await control('Product', row).click();
    await page
      .getByRole('option', { name: 'Lentils · LENTILS', exact: true })
      .click();
    if (row === 30) {
      await expect(table).not.toHaveAttribute('aria-rowcount');
      await control('Comment', row).fill('Keep this edit');
    }
    await add.click();
  }
  await expect(table).toHaveAttribute('aria-rowcount', '32');
  await expect(control('Quantity', 31)).toBeInViewport();
  const price = control('Unit price', 30);
  const comment = control('Comment', 30);
  await expect(comment).toHaveValue('Keep this edit');
  await comment.focus();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(comment).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(price).toBeFocused();
  await control('Comment', 1).click();
  await expect(comment).toHaveCount(0);
  await control('Comment', 31).click();
  await expect(comment).toHaveValue('Keep this edit');
  await page.getByRole('button', { name: 'Actions for surplus entry' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(table).not.toHaveAttribute('aria-rowcount');
  await expect(comment).toHaveValue('Keep this edit');
  await add.click();
  await table
    .getByRole('checkbox', { name: 'Select all surplus entries' })
    .click();
  await expect(page.getByText('31 selected')).toBeVisible();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(control('Product', 1)).toHaveValue('');
  await expect(control('Product', 2)).toHaveCount(0);
  await expect(add).toBeDisabled();
});

test('UpdateSurplus recovers an unmounted error and keeps the corrected cost across a revision', async ({
  page,
  setDraft,
}) => {
  await page.goto('/warehouse/surpluses/9');
  const table = page.getByRole('table', { name: 'Surplus entries' });
  const cost = table.getByLabel('Unit price for row 30', { exact: true });
  const first = table.getByLabel('Comment for row 1', { exact: true });
  await expect(table).toHaveAttribute('aria-rowcount', '61');
  await expect(cost).toHaveCount(0);
  await table.evaluate((element) => {
    const { top, height } = element.getBoundingClientRect();
    window.scrollBy(0, top + (height - window.innerHeight) / 2);
  });
  await cost.clear();
  await first.click();
  await expect(cost).toHaveCount(0);
  const save = page.getByRole('button', { name: 'Save draft' });
  await save.click();
  await expect(cost).toBeFocused();
  await expect(cost).toBeInViewport();
  await expect(cost).toHaveAccessibleDescription('Unit price is required');
  await cost.fill('0');
  await first.click();
  await expect(cost).toHaveCount(0);
  const latest = { ...draftSurplus, version: 2, comment: 'Reviewed' };
  await setDraft(latest);
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))
  );
  await page
    .getByRole('dialog', { name: 'Surplus changed' })
    .getByRole('button', { name: 'Review updates' })
    .click();
  await page.getByRole('button', { name: 'Apply changes' }).click();
  await expect(page.getByLabel('Comment', { exact: true })).toHaveValue(
    'Reviewed'
  );
  await expect(cost).toHaveCount(0);
  await page.route(surplusApiPath, async (route) => {
    if (route.request().method() !== 'PATCH') return route.continue();
    const saved = {
      ...latest,
      version: 3,
      totalPrice: 590,
      surplusEntries: latest.surplusEntries.map((entry, index) =>
        index === 29 ? { ...entry, unitCost: 0 } : entry
      ),
    };
    await setDraft(saved);
    await route.fulfill({ json: saved });
  });
  const patch = page.waitForRequest(
    (request) =>
      request.method() === 'PATCH' && request.url().endsWith(surplusApiPath)
  );
  await save.click();
  const payload = (await patch).postDataJSON();
  expect(payload.expectedVersion).toBe(2);
  expect(payload.surplusEntries).toHaveLength(60);
  expect(payload.surplusEntries[29]).toMatchObject({
    productVariantId: 40,
    unitCost: 0,
  });
  expect(payload).not.toHaveProperty('comment');
  await expect(page.getByText('Surplus draft saved.')).toBeVisible();
});
