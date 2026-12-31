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

test('searches products through the URL, reload, and list modes', async ({
  context,
  page,
  request,
  baseURL,
}) => {
  const token = `products-search-${randomUUID()}`;
  const endpoint = `http://127.0.0.1:3101/__test/sessions/${token}`;
  const session = await request.put(endpoint, {
    data: {
      saved: draftSupply,
      products: [
        createVariant(1, 'Jasmine Rice 1 kg'),
        createVariant(2, 'Jasmine Rice 5 kg'),
        createVariant(3, 'Sunflower Oil 1 L'),
      ],
      productGroup: {
        id: 1,
        name: 'Jasmine Rice',
        description: '',
        status: 'ACTIVE',
        createdAt: '2026-07-01T00:00:00Z',
        category: {
          id: 1,
          name: 'Grains',
          createdAt: '2026-07-01T00:00:00Z',
        },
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

    const searchField = page.getByRole('searchbox', {
      name: 'Search products',
    });
    const oil = page.getByText('Sunflower Oil 1 L', { exact: true });
    await expect(oil).toBeVisible();

    await searchField.pressSequentially('rice', { delay: 50 });
    await expect(page).toHaveURL(/\/products\?page=1&size=10&search=rice$/);
    await expect(oil).toHaveCount(0);
    await expect(
      page.getByText('Jasmine Rice 1 kg', { exact: true })
    ).toBeVisible();
    await expect(searchField).toBeFocused();

    await page.reload();
    await expect(searchField).toHaveValue('rice');
    await expect(oil).toHaveCount(0);

    await searchField.fill('basmati');
    await expect(
      page.getByText('No variants match your search.')
    ).toBeVisible();

    await searchField.fill('jasmine');
    await page.getByRole('button', { name: 'Products' }).click();
    await expect(page).toHaveURL(/search=jasmine&listMode=products$/);
    await expect(
      page.getByRole('link', { name: 'Jasmine Rice', exact: true })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(page).toHaveURL(/size=10&listMode=products$/);
    await expect(searchField).toHaveValue('');
  } finally {
    await request.delete(endpoint);
  }
});
