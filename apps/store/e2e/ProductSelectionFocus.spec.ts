import { expect, type Page } from '@playwright/test';
import { draftSupply, supplyPath, test as supplyTest } from './fixtures/supply';
import { test as surplusTest } from './fixtures/surplus';

const checkSelectionFocus = async (page: Page) => {
  const table = page.getByRole('table', { name: /^(Supply|Surplus) entries$/ });
  await expect(table).toHaveAttribute('aria-rowcount', '61');
  // Wait for hydration before editing the last row.
  await table
    .getByRole('button', { name: 'Actions for Product 1', exact: true })
    .click();
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeVisible();
  await page.keyboard.press('Escape');
  const price = table.getByLabel('Unit price for row 60', { exact: true });
  await price.clear();
  const save = page.getByRole('button', { name: 'Save draft' });
  await save.click();
  await expect(price).toBeFocused();

  const checkbox = table.getByRole('checkbox', {
    name: 'Select Product 1',
    exact: true,
  });
  await checkbox.focus();
  for (const selected of [true, false]) {
    await page.keyboard.press('Space');
    await expect(checkbox).toBeChecked({ checked: selected });
    await expect(
      page.getByRole('button', { name: 'Clear selection' })
    ).toBeVisible({ visible: selected });
    // Allow any focus recovery scheduled by the action bar to run.
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    );
    await expect(checkbox).toBeFocused();
    await expect(checkbox).toBeInViewport();
  }

  await save.click();
  await expect(price).toBeFocused();
};

surplusTest(
  'Surplus keeps selection focus after a failed save',
  async ({ page }) => {
    await page.goto('/warehouse/surpluses/9');
    await checkSelectionFocus(page);
  }
);

supplyTest(
  'Supply keeps selection focus after a failed save',
  async ({ page, savedSupply }) => {
    const entry = draftSupply.supplyEntries[0];
    await savedSupply.replace({
      totalPrice: 600,
      supplyEntries: Array.from({ length: 60 }, (_, index) => ({
        ...entry,
        id: index + 1,
        productVariant: {
          ...entry.productVariant,
          id: index + 11,
          name: `Product ${index + 1}`,
          sku: `P${index + 1}`,
        },
      })),
    });
    await page.goto(supplyPath);
    await checkSelectionFocus(page);
  }
);
