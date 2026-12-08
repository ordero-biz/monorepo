import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import type { ProductGroupDetails } from '../src/lib/domain/products/types';
import { draftSupply } from './fixtures/supply';

const productGroupFixture: ProductGroupDetails = {
  id: 42,
  name: 'Classic Cotton Tee',
  description: '280gsm organic cotton',
  status: 'ACTIVE',
  createdAt: '2026-07-03T07:20:30.291Z',
  category: {
    id: 2,
    name: 'Apparel',
    createdAt: '2026-07-01T07:20:30.291Z',
  },
  productVariants: [
    {
      id: 101,
      name: 'Classic Cotton Tee Navy S',
      description: 'Navy small description',
      status: 'ACTIVE',
      sku: 'TEE-NVY-S',
      barcode: '5060891240007',
      createdAt: '2026-07-03T07:20:30.291Z',
      productVariantAttributeValues: [
        {
          id: 1,
          attribute: {
            id: 10,
            name: 'Color',
            sortOrder: 1,
            createdAt: '2026-07-01T07:20:30.291Z',
          },
          attributeValue: {
            id: 11,
            name: 'Navy',
            sortOrder: 1,
            createdAt: '2026-07-01T07:20:30.291Z',
          },
        },
      ],
    },
    {
      id: 102,
      name: 'Classic Cotton Tee Olive M',
      description: '',
      status: 'DRAFT',
      sku: 'TEE-OLV-M',
      barcode: '5060891240014',
      createdAt: '2026-07-03T07:20:30.291Z',
      productVariantAttributeValues: [],
    },
  ],
};

test('synchronizes variant selection with URL history on desktop and switches panes on mobile', async ({
  context,
  page,
  request,
  baseURL,
}) => {
  const token = `product-detail-variants-${randomUUID()}`;
  const endpoint = `http://127.0.0.1:3101/__test/sessions/${token}`;
  const session = await request.put(endpoint, {
    data: {
      productGroup: productGroupFixture,
      saved: draftSupply,
      products: productGroupFixture.productVariants ?? [],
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

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/products/42');

    const variantsRegion = page.getByRole('region', {
      name: 'Product variants',
    });
    const detailRegion = page.getByRole('region', {
      name: 'Selected variant details',
    });

    await expect(variantsRegion).toBeVisible();
    await expect(detailRegion).toBeVisible();
    await expect(detailRegion.getByText('Variant 1 of 2')).toBeVisible();
    await expect(
      detailRegion.getByText('Classic Cotton Tee Navy S')
    ).toBeVisible();

    await variantsRegion
      .getByRole('button', { name: /Classic Cotton Tee Olive M/i })
      .click();

    await expect(page).toHaveURL(/\/products\/42\?variant=102$/);
    await expect(detailRegion.getByText('Variant 2 of 2')).toBeVisible();
    await expect(
      detailRegion.getByText('Classic Cotton Tee Olive M')
    ).toBeVisible();

    await page.goBack();

    await expect(page).toHaveURL(/\/products\/42$/);
    await expect(detailRegion.getByText('Variant 1 of 2')).toBeVisible();
    await expect(
      detailRegion.getByText('Classic Cotton Tee Navy S')
    ).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });

    await expect(variantsRegion).toBeVisible();
    await expect(detailRegion).toBeHidden();

    await variantsRegion
      .getByRole('button', { name: /Classic Cotton Tee Olive M/i })
      .click();

    await expect(page).toHaveURL(/\/products\/42\?variant=102$/);
    await expect(variantsRegion).toBeHidden();
    await expect(detailRegion).toBeVisible();
    await expect(
      detailRegion.getByText('Classic Cotton Tee Olive M')
    ).toBeVisible();

    await detailRegion
      .getByRole('button', { name: /Back to variants/i })
      .click();

    await expect(page).toHaveURL(/\/products\/42$/);
    await expect(variantsRegion).toBeVisible();
    await expect(detailRegion).toBeHidden();
  } finally {
    await request.delete(endpoint);
  }
});
