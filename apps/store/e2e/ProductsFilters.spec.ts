import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import type { ProductVariant } from '../src/lib/domain/products/types';
import { draftSupply } from './fixtures/supply';

const createVariant = (id: number, name: string): ProductVariant => ({
  id,
  name,
  description: '',
  status: 'ACTIVE',
  sku: `SKU-${id}`,
  barcode: `482000111000${id}`,
  unitOfMeasurement: draftSupply.supplyEntries[0].unitOfMeasurement,
  createdAt: '2026-07-01T00:00:00Z',
  productVariantAttributeValues: [],
});

const createCategory = (id: number, name: string) => ({
  id,
  name,
  sortOrder: id,
  status: 'ACTIVE' as const,
  createdAt: '2026-07-01T00:00:00Z',
});

test('filters products by categories through the panel, URL and reload', async ({
  context,
  page,
  request,
  baseURL,
}) => {
  const token = `products-filters-${randomUUID()}`;
  const endpoint = `http://127.0.0.1:3101/__test/sessions/${token}`;
  const session = await request.put(endpoint, {
    data: {
      saved: draftSupply,
      categories: [createCategory(1, 'Grains'), createCategory(2, 'Oils')],
      products: [createVariant(1, 'Jasmine Rice 1 kg')],
      productGroup: {
        id: 1,
        name: 'Jasmine Rice',
        description: '',
        status: 'ACTIVE',
        createdAt: '2026-07-01T00:00:00Z',
        category: createCategory(1, 'Grains'),
      },
      unit: draftSupply.supplyEntries[0].unitOfMeasurement,
    },
  });
  expect(session.ok()).toBeTruthy();

  try {
    await context.addCookies([
      {
        name: 'ordero_access_token',
        value: token,
        url: baseURL,
        httpOnly: true,
        sameSite: 'Lax',
      },
    ]);
    await page.goto('/products?page=2&size=10');

    const rice = page.getByText('Jasmine Rice 1 kg', { exact: true });
    await expect(rice).toBeVisible();

    const filtersButton = page.getByRole('button', { name: /^Filters/ });
    await filtersButton.click();
    await page.getByRole('combobox', { name: 'Category' }).click();
    await page.getByRole('option', { name: 'Oils' }).click();

    await expect(page).toHaveURL(/\/products\?page=1&size=10&categoryIds=2$/);
    await expect(
      page.getByText('No variants match these filters.')
    ).toBeVisible();

    // The list stays open, so a second category adds to the first.
    await page.getByRole('option', { name: 'Grains' }).click();
    await expect(page).toHaveURL(
      /\/products\?page=1&size=10&categoryIds=2&categoryIds=1$/
    );
    await expect(rice).toBeVisible();

    const filtersPanel = page.getByRole('dialog', { name: 'Filters' });
    await filtersPanel.getByRole('button', { name: 'Remove Grains' }).click();
    await expect(page).toHaveURL(/\/products\?page=1&size=10&categoryIds=2$/);
    await expect(rice).toHaveCount(0);

    await page.getByRole('button', { name: 'Close filters' }).click();
    await expect(
      page.getByRole('button', { name: 'Filters, 1 applied' })
    ).toBeFocused();

    const appliedFilters = page.getByRole('list', { name: 'Applied filters' });
    await expect(appliedFilters).toContainText('Category:Oils');

    await page.goBack();
    await expect(appliedFilters).toContainText('Category:OilsGrains');
    await expect(rice).toBeVisible();
    await page.goBack();
    await expect(appliedFilters).toHaveText('Category:OilsClear all');
    await page.goBack();
    await expect(page).toHaveURL(/\/products\?page=2&size=10$/);
    await expect(rice).toBeVisible();
    await expect(appliedFilters).toHaveCount(0);

    await page.goForward();
    await expect(appliedFilters).toContainText('Category:Oils');
    await expect(rice).toHaveCount(0);

    await page.reload();
    await expect(appliedFilters).toContainText('Category:Oils');
    await expect(rice).toHaveCount(0);

    await page.getByRole('button', { name: 'Clear all' }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Filters' })).toBeFocused();
    await expect(page).toHaveURL(/\/products\?page=1&size=10$/);
    await expect(appliedFilters).toHaveCount(0);
    await expect(rice).toBeVisible();
  } finally {
    await request.delete(endpoint);
  }
});
