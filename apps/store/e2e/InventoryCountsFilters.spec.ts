import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import type { InventoryCount } from '../src/lib/domain/inventory-counts/types';
import type { Warehouse } from '../src/lib/domain/warehouses/types';
import { draftSupply } from './fixtures/supply';

const createWarehouse = (id: number, name: string): Warehouse => ({
  id,
  name,
  status: 'ACTIVE',
  address: null,
  comment: '',
  phone: null,
  totalItemQuantity: 0,
  totalPrice: 0,
});

const mainWarehouse = createWarehouse(1, 'Main Warehouse');
const eastWarehouse = createWarehouse(2, 'East Warehouse');

const createInventoryCount = (
  id: number,
  { id: warehouseId, name, status: warehouseStatus }: Warehouse,
  status: InventoryCount['status']
): InventoryCount => {
  const startedAt = status === 'DRAFT' ? null : '2026-12-30T10:00:00Z';
  const completedAt = status === 'COMPLETED' ? '2026-12-31T10:00:00Z' : null;

  return {
    id,
    warehouse: { id: warehouseId, name, status: warehouseStatus },
    inventoryCountNumber: `INV-00${id}`,
    status,
    comment: null,
    startedAt,
    startedBy: startedAt && 'owner@example.test',
    completedAt,
    completedBy: completedAt && 'owner@example.test',
    createdAt: '2026-12-29T10:00:00Z',
    createdBy: 'owner@example.test',
    updatedAt: '2026-12-31T10:00:00Z',
    updatedBy: 'owner@example.test',
    version: 1,
  };
};

test('filters inventory counts by status and warehouse through the URL', async ({
  context,
  page,
  request,
  baseURL,
}) => {
  const token = `inventory-counts-filters-${randomUUID()}`;
  const endpoint = `http://127.0.0.1:3101/__test/sessions/${token}`;
  const session = await request.put(endpoint, {
    data: {
      saved: draftSupply,
      products: [],
      unit: draftSupply.supplyEntries[0].unitOfMeasurement,
      warehouses: [mainWarehouse, eastWarehouse],
      inventoryCounts: [
        createInventoryCount(1, mainWarehouse, 'COMPLETED'),
        createInventoryCount(2, mainWarehouse, 'IN_PROGRESS'),
        createInventoryCount(3, eastWarehouse, 'DRAFT'),
      ],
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
    await page.goto('/warehouse/inventory-counts?page=1&size=10');

    const rows = page
      .getByRole('table', { name: 'Inventory counts list' })
      .getByRole('row');
    await expect(rows).toHaveCount(4);

    await page.getByRole('button', { name: 'Filters' }).click();
    await page.getByRole('combobox', { name: 'Warehouse' }).click();
    await page.getByRole('option', { name: 'Main Warehouse' }).click();
    await expect(page).toHaveURL(/\?page=1&size=10&warehouseId=1$/);
    await expect(
      page.getByRole('button', { name: 'Show 2 results' })
    ).toBeVisible();

    await page.getByRole('combobox', { name: 'Status' }).click();
    await page.getByRole('option', { name: 'In progress' }).click();
    await expect(page).toHaveURL(
      /\?page=1&size=10&warehouseId=1&status=IN_PROGRESS$/
    );
    await page.getByRole('button', { name: 'Close filters' }).click();
    const filtersButton = page.getByRole('button', {
      name: 'Filters, 2 applied',
    });
    await expect(filtersButton).toBeFocused();
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(1)).toContainText('INV-002');

    await page.reload();
    const appliedFilters = page.getByRole('list', { name: 'Applied filters' });
    await expect(appliedFilters).toContainText('Status:In progress');
    await expect(appliedFilters).toContainText('Warehouse:Main Warehouse');
    await expect(rows).toHaveCount(2);

    await page.goBack();
    await expect(appliedFilters).not.toContainText('Status');
    await expect(rows).toHaveCount(3);

    await page.goForward();
    await expect(rows).toHaveCount(2);
    await page.getByRole('button', { name: 'Clear all' }).click();
    await expect(page).toHaveURL(/\?page=1&size=10$/);
    await expect(rows).toHaveCount(4);
  } finally {
    await request.delete(endpoint);
  }
});
