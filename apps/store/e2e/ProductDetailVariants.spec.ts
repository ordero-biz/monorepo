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
    status: 'ACTIVE',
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
      unitOfMeasurement: draftSupply.supplyEntries[0].unitOfMeasurement,
      createdAt: '2026-07-03T07:20:30.291Z',
      productVariantAttributeValues: [
        {
          id: 1,
          attribute: {
            id: 10,
            name: 'Color',
            sortOrder: 1,
            status: 'ACTIVE',
            createdAt: '2026-07-01T07:20:30.291Z',
          },
          attributeValue: {
            id: 11,
            name: 'Navy',
            sortOrder: 1,
            status: 'ACTIVE',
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
      unitOfMeasurement: draftSupply.supplyEntries[0].unitOfMeasurement,
      createdAt: '2026-07-03T07:20:30.291Z',
      productVariantAttributeValues: [],
    },
  ],
};

test('replaces variant URL without pushing browser history on desktop and switches panes on mobile', async ({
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
    await page.goto('/warehouses');
    await expect(page).toHaveURL(/\/warehouses$/);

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
    await expect(detailRegion.getByText('Bag (bag)')).toBeVisible();

    await variantsRegion
      .getByRole('button', { name: /Classic Cotton Tee Olive M/i })
      .click();

    await expect(page).toHaveURL(/\/products\/42\?variant=102$/);
    await expect(detailRegion.getByText('Variant 2 of 2')).toBeVisible();
    await expect(
      detailRegion.getByText('Classic Cotton Tee Olive M')
    ).toBeVisible();

    await page.goBack();

    await expect(page).toHaveURL(/\/warehouses$/);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/products/42');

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

test('creates, edits, activates, and deletes draft product variants', async ({
  context,
  page,
  request,
  baseURL,
}) => {
  const token = `product-detail-variant-mutations-${randomUUID()}`;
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

    await variantsRegion.getByRole('button', { name: 'Add variant' }).click();
    const createDialog = page.getByRole('dialog', { name: 'Add variant' });
    await createDialog.getByLabel(/Variant name/i).fill('Black L');
    await createDialog.getByLabel(/SKU/i).fill('TEE-BLK-L');
    await createDialog.getByLabel(/Barcode/i).fill('5060891240099');
    await createDialog.getByRole('button', { name: 'Create variant' }).click();

    await expect(createDialog).toBeHidden();
    await expect(page).toHaveURL(/\/products\/42\?variant=201$/);
    await expect(detailRegion.getByText('Black L')).toBeVisible();
    await expect(detailRegion.getByText('Bag (bag)')).toBeVisible();

    await detailRegion.getByRole('button', { name: 'Edit' }).click();
    await detailRegion.getByLabel(/Variant name/i).fill('Black L Updated');
    await detailRegion.getByRole('button', { name: 'Save changes' }).click();

    await expect(detailRegion.getByText('Black L Updated')).toBeVisible();

    await detailRegion.getByRole('button', { name: 'Activate' }).click();
    const activateDialog = page.getByRole('dialog', {
      name: 'Activate variant',
    });
    await activateDialog.getByRole('button', { name: 'Activate' }).click();

    await expect(activateDialog).toBeHidden();
    await expect(
      detailRegion.getByRole('button', { name: 'Activate' })
    ).toBeHidden();

    await variantsRegion
      .getByRole('button', { name: /Classic Cotton Tee Olive M/i })
      .click();
    await expect(page).toHaveURL(/\/products\/42\?variant=102$/);

    await detailRegion
      .getByRole('button', { name: 'Actions for Classic Cotton Tee Olive M' })
      .click();
    await page.getByRole('menuitem', { name: 'Delete variant' }).click();
    const deleteDialog = page.getByRole('dialog', { name: 'Delete variant' });
    await deleteDialog.getByRole('button', { name: 'Delete' }).click();

    await expect(deleteDialog).toBeHidden();
    await expect(page).toHaveURL(/\/products\/42$/);
    await expect(
      variantsRegion.getByRole('button', {
        name: /Classic Cotton Tee Olive M/i,
      })
    ).toBeHidden();
  } finally {
    await request.delete(endpoint);
  }
});

test('skips the deleted draft product on browser Back after selecting a variant', async ({
  context,
  page,
  request,
  baseURL,
}) => {
  const token = `product-detail-delete-history-${randomUUID()}`;
  const endpoint = `http://127.0.0.1:3101/__test/sessions/${token}`;
  const draftProductFixture: ProductGroupDetails = {
    ...productGroupFixture,
    status: 'DRAFT',
    productVariants: (productGroupFixture.productVariants ?? []).map(
      (variant) => ({
        ...variant,
        status: 'DRAFT',
      })
    ),
  };
  const session = await request.put(endpoint, {
    data: {
      productGroup: draftProductFixture,
      saved: draftSupply,
      products: draftProductFixture.productVariants ?? [],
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
    await page.goto('/warehouses');
    await expect(page).toHaveURL(/\/warehouses$/);

    await page.goto('/products/42');
    const variantsRegion = page.getByRole('region', {
      name: 'Product variants',
    });
    const productDetailsRegion = page.getByRole('region', {
      name: 'Product details',
    });

    await variantsRegion
      .getByRole('button', { name: /Classic Cotton Tee Olive M/i })
      .click();
    await expect(page).toHaveURL(/\/products\/42\?variant=102$/);

    await productDetailsRegion
      .getByRole('button', { name: 'Actions for Classic Cotton Tee' })
      .click();
    await page.getByRole('menuitem', { name: 'Delete product' }).click();
    const deleteDialog = page.getByRole('dialog', { name: 'Delete product' });
    await deleteDialog.getByRole('button', { name: 'Delete' }).click();

    await expect(page).toHaveURL(/\/products$/);

    await page.goBack();
    await expect(page).toHaveURL(/\/warehouses$/);
  } finally {
    await request.delete(endpoint);
  }
});

test('edits and activates a draft product, unlocking variant activation', async ({
  context,
  page,
  request,
  baseURL,
}) => {
  const token = `product-detail-draft-lifecycle-${randomUUID()}`;
  const endpoint = `http://127.0.0.1:3101/__test/sessions/${token}`;
  const draftProductFixture: ProductGroupDetails = {
    ...productGroupFixture,
    status: 'DRAFT',
    productVariants: (productGroupFixture.productVariants ?? []).map(
      (variant) => ({
        ...variant,
        status: 'DRAFT',
      })
    ),
  };
  const session = await request.put(endpoint, {
    data: {
      productGroup: draftProductFixture,
      saved: draftSupply,
      products: draftProductFixture.productVariants ?? [],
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

    const productDetailsRegion = page.getByRole('region', {
      name: 'Product details',
    });
    const detailRegion = page.getByRole('region', {
      name: 'Selected variant details',
    });

    await expect(
      detailRegion.getByRole('button', { name: 'Activate' })
    ).toBeDisabled();

    await productDetailsRegion.getByRole('button', { name: 'Edit' }).click();
    await productDetailsRegion
      .getByLabel(/Product name/i)
      .fill('Heavyweight Cotton Tee');
    await productDetailsRegion
      .getByRole('button', { name: 'Save changes' })
      .click();

    await expect(
      page.getByRole('heading', { name: 'Heavyweight Cotton Tee' })
    ).toBeVisible();

    await productDetailsRegion
      .getByRole('button', { name: 'Activate' })
      .click();
    const activateProductDialog = page.getByRole('dialog', {
      name: 'Activate product',
    });
    await activateProductDialog
      .getByRole('button', { name: 'Activate' })
      .click();

    await expect(activateProductDialog).toBeHidden();
    await expect(
      productDetailsRegion.getByRole('button', { name: 'Edit' })
    ).toBeHidden();
    await expect(
      productDetailsRegion.getByRole('button', { name: 'Activate' })
    ).toBeHidden();

    const activateVariantButton = detailRegion.getByRole('button', {
      name: 'Activate',
    });
    await expect(activateVariantButton).toBeEnabled();
    await activateVariantButton.click();

    const activateVariantDialog = page.getByRole('dialog', {
      name: 'Activate variant',
    });
    await activateVariantDialog
      .getByRole('button', { name: 'Activate' })
      .click();

    await expect(activateVariantDialog).toBeHidden();
    await expect(activateVariantButton).toBeHidden();
  } finally {
    await request.delete(endpoint);
  }
});
