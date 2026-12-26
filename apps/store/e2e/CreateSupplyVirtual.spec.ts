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
  await page.getByRole('button', { name: 'Show all products' }).click();
  await expect(table.getByRole('row')).toHaveCount(35);
  await expect(comment).toHaveValue('Retain after scrolling');
  await page
    .getByRole('button', { name: 'Show visible products only' })
    .click();
  await expect(quantity).toHaveCount(0);
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(
    page.getByRole('combobox', { name: 'Supplier', exact: true })
  ).toBeFocused();
  await expect(
    page.getByText('33 products need attention. First error in row 1.')
  ).toBeVisible();
  await page.getByRole('button', { name: 'Go to first product error' }).click();
  await expect(control('Unit', 1)).toBeFocused();
  await page.getByRole('combobox', { name: 'Supplier', exact: true }).click();
  await page.getByRole('option', { name: 'Fresh Farms', exact: true }).click();
  await page.getByRole('combobox', { name: 'Warehouse', exact: true }).click();
  await page
    .getByRole('option', { name: 'Main Warehouse', exact: true })
    .click();
  await page
    .getByRole('textbox', { name: 'Supply number', exact: true })
    .fill('SUP-NEW');
  await control('Unit', 1).click();
  await page.getByRole('option', { name: /Bag/ }).click();
  await control('Quantity', 1).fill('2');
  await control('Unit price', 1).fill('3');
  await expect(
    page.getByText('32 products need attention. First error in row 2.')
  ).toBeVisible();
  await control('Comment', 34).click();
  await expect(control('Unit', 2)).toHaveCount(0);
  const actions = page.getByRole('complementary', {
    name: 'Supply creation actions',
  });
  const jump = actions.getByRole('button', {
    name: 'Go to first product error',
  });
  const summary = actions.getByText(
    '32 products need attention. First error in row 2.'
  );
  await expect(summary).toBeInViewport({ ratio: 1 });
  await expect(jump).toBeInViewport({ ratio: 1 });
  const centers = await Promise.all(
    [
      actions.getByText(/1 product · Total/),
      summary,
      jump,
      actions.getByRole('button', { name: 'Save draft' }),
    ].map((item) =>
      item.evaluate((element) => {
        const { top, height } = element.getBoundingClientRect();
        return top + height / 2;
      })
    )
  );
  expect(Math.max(...centers) - Math.min(...centers)).toBeLessThan(2);
  await jump.click();
  await expect(control('Unit', 2)).toBeFocused();
  await control('Comment', 34).click();
  await expect(control('Unit', 2)).toHaveCount(0);
  await page.getByRole('button', { name: 'Finalize supply' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Finalize supply' })
    .click();
  await expect(control('Unit', 2)).toBeFocused();
  await expect(control('Unit', 2)).toBeInViewport();
  await table
    .getByRole('checkbox', { name: 'Select all supply entries' })
    .click();
  await expect(page.getByText('34 selected')).toBeVisible();
  await expect(
    page
      .getByRole('complementary', { name: 'Supply entry bulk actions' })
      .getByRole('button', { name: 'Go to first product error' })
  ).toBeInViewport();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(control('Product', 1)).toBeVisible();
  await expect(control('Product', 2)).toHaveCount(0);
  await expect(add).toBeDisabled();
});
