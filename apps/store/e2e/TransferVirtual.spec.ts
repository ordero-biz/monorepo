import {
  draftTransfer,
  expect,
  mainWarehouseStock,
  test,
  transferPath,
} from './fixtures/transfer';

const stock = Array.from({ length: 30 }, (_, i) => ({
  ...mainWarehouseStock[0],
  productVariant: {
    id: i + 11,
    name: `Product ${i + 1}`,
    sku: `P${i + 1}`,
    barcode: '',
  },
  quantity: 20,
  totalPrice: 100,
}));

test.use({
  sourceStock: [stock, { scope: 'test' }],
  viewport: { width: 1440, height: 900 },
});

test('CreateTransfer directs product errors to the missing source, then to the enabled picker', async ({
  page,
}) => {
  await page.goto('/warehouse/transfers/add');
  const source = page.getByRole('combobox', { name: /From warehouse/ });
  const product = page.getByLabel('Product for row 1', { exact: true });
  const jump = page.getByRole('button', { name: 'Go to first product error' });
  await expect(product).toBeDisabled();
  await page.getByLabel('Quantity for row 1', { exact: true }).fill('2');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByRole('textbox', { name: /^Name/ })).toBeFocused();
  await jump.click();
  await expect(source).toBeFocused();
  await source.click();
  await page.getByRole('option', { name: /Main Warehouse/ }).click();
  await expect(product).toBeEnabled();
  await jump.focus();
  await page.keyboard.press('Enter');
  await expect(product).toBeFocused();
});

test('CreateTransfer preserves edits, focus and selection across the virtualization cutoff', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto('/warehouse/transfers/add');
  const table = page.getByRole('table', { name: 'Transfer entries' });
  const add = page.getByRole('button', { name: '+ Add another product' });
  const control = (label: string, row: number) =>
    table.getByLabel(`${label} for row ${row}`, { exact: true });
  await page.getByRole('combobox', { name: /From warehouse/ }).click();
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
  await page
    .getByRole('button', { name: 'Actions for transfer entry' })
    .click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(table).not.toHaveAttribute('aria-rowcount');
  await expect(comment).toHaveValue('Keep this edit');
  await add.click();
  await table
    .getByRole('checkbox', { name: 'Select all transfer entries' })
    .click();
  await expect(page.getByText('31 selected')).toBeVisible();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(control('Product', 1)).toHaveValue('');
  await expect(control('Product', 2)).toHaveCount(0);
  await expect(add).toBeDisabled();
});

test('UpdateTransfer returns to a rejected quantity in an unmounted row after confirming transfer', async ({
  page,
  savedTransfer,
}) => {
  const first = draftTransfer.transferEntries[0];
  await savedTransfer.replace({
    transferEntries: Array.from({ length: 60 }, (_, i) => ({
      ...first,
      id: i + 1,
      productVariant: {
        ...first.productVariant,
        id: i + 11,
        name: `Product ${i + 1}`,
      },
    })),
  });
  await page.goto(transferPath);
  const table = page.getByRole('table', { name: 'Transfer entries' });
  const quantity = table.getByLabel('Quantity for row 30', { exact: true });
  await expect(table).toHaveAttribute('aria-rowcount', '61');
  await expect(quantity).toHaveCount(0);
  await table.evaluate((element) => {
    const { top, height } = element.getBoundingClientRect();
    window.scrollBy(0, top + (height - window.innerHeight) / 2);
  });
  await quantity.fill('');
  await page.getByLabel('Comment for row 1', { exact: true }).click();
  await expect(quantity).toHaveCount(0);
  await page.getByRole('button', { name: 'Transfer', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Start transfer' })
    .click();
  await expect(quantity).toBeFocused();
  await expect(quantity).toBeInViewport();
  await expect(quantity).toHaveAccessibleDescription('Quantity is required');
  await quantity.fill('3');
  await expect(
    page.getByRole('button', { name: 'Go to first product error' })
  ).toHaveCount(0);
});
