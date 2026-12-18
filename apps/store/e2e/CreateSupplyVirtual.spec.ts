import { expect, test } from './fixtures/supply';

test('CreateSupply keeps edits, blur errors and selection across virtual rows', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/warehouse/supplies/add');
  const table = page.getByRole('table', { name: 'Supply entries' });
  const add = page.getByRole('button', { name: '+ Add another product' });
  const control = (label: string, row: number) =>
    table.getByLabel(`${label} for row ${row}`, { exact: true });
  for (let row = 1; row <= 33; row++) {
    await control('Product', row).click();
    await page
      .getByRole('option', { name: 'Lentils · LENTILS', exact: true })
      .click();
    await add.click();
  }
  await expect(table).toHaveAttribute('aria-rowcount', '35');
  await expect(control('Quantity', 34)).toBeInViewport();
  const quantity = control('Quantity', 32);
  const comment = control('Comment', 32);
  await quantity.fill('0');
  await comment.fill('Retain after scrolling');
  await expect(quantity).toHaveAccessibleDescription(
    'Quantity must be greater than 0'
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(comment).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(control('Unit price', 32)).toBeFocused();
  await control('Comment', 1).click();
  await expect(quantity).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(comment).toHaveValue('Retain after scrolling');
  await expect(quantity).toHaveAccessibleDescription(
    'Quantity must be greater than 0'
  );
  await quantity.fill('2');
  await expect(quantity).not.toHaveAttribute('aria-invalid', 'true');
  await table
    .getByRole('checkbox', { name: 'Select all supply entries' })
    .click();
  await expect(page.getByText('34 selected')).toBeVisible();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(control('Product', 1)).toBeVisible();
  await expect(control('Product', 2)).toHaveCount(0);
  await expect(add).toBeDisabled();
});
