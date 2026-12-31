import { draftLoss, expect, lossApiPath, test } from './fixtures/loss';

test.use({ viewport: { width: 1440, height: 900 } });

test('CreateLoss preserves edits, focus and selection across the virtualization cutoff', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto('/warehouse/losses/add');
  const table = page.getByRole('table', { name: 'Loss entries' });
  const add = page.getByRole('button', { name: '+ Add another product' });
  const control = (label: string, row: number) =>
    table.getByLabel(`${label} for row ${row}`, { exact: true });
  await page.getByRole('combobox', { name: /Warehouse/ }).click();
  await page.getByRole('option', { name: /Main Warehouse/ }).click();
  for (let row = 1; row <= 30; row++) {
    await control('Product', row).click();
    if (row === 2)
      await expect(
        page.getByRole('option', { name: /Product 1 · P1/ })
      ).toHaveAttribute('aria-disabled', 'true');
    await page
      .getByRole('option', { name: new RegExp(`Product ${row} · P${row}\\b`) })
      .click();
    if (row === 30) {
      await expect(table).not.toHaveAttribute('aria-rowcount');
      await control('Comment', row).fill('Keep this edit');
    }
    await add.click();
  }
  await expect(table).toHaveAttribute('aria-rowcount', '32');
  await expect(control('Quantity', 31)).toBeInViewport();
  const useAll = table.getByRole('button', {
    name: 'Use all available for row 30',
  });
  const comment = control('Comment', 30);
  await expect(comment).toHaveValue('Keep this edit');
  await comment.focus();
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(comment).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(useAll).toBeFocused();
  await useAll.click();
  await expect(control('Quantity', 30)).toHaveValue('20');
  await control('Comment', 1).click();
  await expect(comment).toHaveCount(0);
  await control('Comment', 31).click();
  await expect(comment).toHaveValue('Keep this edit');
  await expect(control('Quantity', 30)).toHaveValue('20');
  await page.getByRole('button', { name: 'Actions for loss entry' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(table).not.toHaveAttribute('aria-rowcount');
  await expect(comment).toHaveValue('Keep this edit');
  await add.click();
  await table
    .getByRole('checkbox', { name: 'Select all loss entries' })
    .click();
  await expect(page.getByText('31 selected')).toBeVisible();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(control('Product', 1)).toHaveValue('');
  await expect(control('Product', 2)).toHaveCount(0);
  await expect(add).toBeDisabled();
});

test('UpdateLoss recovers an unmounted error and keeps the corrected quantity across a revision', async ({
  page,
  setDraft,
}) => {
  await page.goto('/warehouse/losses/9');
  const table = page.getByRole('table', { name: 'Loss entries' });
  const quantity = table.getByLabel('Quantity for row 30', { exact: true });
  const first = table.getByLabel('Comment for row 1', { exact: true });
  await expect(table).toHaveAttribute('aria-rowcount', '61');
  await expect(quantity).toHaveCount(0);
  await table.evaluate((element) => {
    const { top, height } = element.getBoundingClientRect();
    window.scrollBy(0, top + (height - window.innerHeight) / 2);
  });
  await quantity.clear();
  await first.click();
  await expect(quantity).toHaveCount(0);
  const save = page.getByRole('button', { name: 'Save draft' });
  await save.click();
  await expect(quantity).toBeFocused();
  await expect(quantity).toBeInViewport();
  await expect(quantity).toHaveAccessibleDescription('Quantity is required');
  await quantity.fill('7');
  await first.click();
  await expect(quantity).toHaveCount(0);
  const latest = { ...draftLoss, version: 2, comment: 'Reviewed' };
  await setDraft(latest);
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))
  );
  await page
    .getByRole('dialog', { name: 'Loss changed' })
    .getByRole('button', { name: 'Review updates' })
    .click();
  await page.getByRole('button', { name: 'Apply changes' }).click();
  await expect(page.getByLabel('Comment', { exact: true })).toHaveValue(
    'Reviewed'
  );
  await expect(quantity).toHaveCount(0);
  await page.route(lossApiPath, async (route) => {
    if (route.request().method() !== 'PATCH') return route.continue();
    const saved = {
      ...latest,
      version: 3,
      totalPrice: 625,
      lossEntries: latest.lossEntries.map((entry, index) =>
        index === 29 ? { ...entry, quantity: 7 } : entry
      ),
    };
    await setDraft(saved);
    await route.fulfill({ json: saved });
  });
  const patch = page.waitForRequest(
    (request) =>
      request.method() === 'PATCH' && request.url().endsWith(lossApiPath)
  );
  await save.click();
  const payload = (await patch).postDataJSON();
  expect(payload.expectedVersion).toBe(2);
  expect(payload.lossEntries).toHaveLength(60);
  expect(payload.lossEntries[29]).toMatchObject({
    productVariantId: 40,
    quantity: 7,
  });
  expect(payload).not.toHaveProperty('comment');
  await expect(page.getByText('Loss draft saved.')).toBeVisible();
});
