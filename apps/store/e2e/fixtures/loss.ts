import { randomUUID } from 'node:crypto';
import { test as base, expect } from '@playwright/test';
import type { LossDetails } from '../../src/lib/domain/losses/types';
import { draftSupply, products } from './supply';

const unit = draftSupply.supplyEntries[0].unitOfMeasurement;
export const lossApiPath = '/api/backend/api/v1/inventory-losses/9';
export const draftLoss: LossDetails = {
  id: 9,
  type: 'MANUAL',
  status: 'DRAFT',
  version: 1,
  lossNumber: 'LOS-009',
  warehouse: draftSupply.warehouse,
  warehouseTransfer: null,
  createdAt: draftSupply.createdAt,
  createdBy: draftSupply.createdBy,
  updatedAt: draftSupply.updatedAt,
  updatedBy: draftSupply.updatedBy,
  completedAt: null,
  completedBy: null,
  comment: null,
  totalPrice: 600,
  lossEntries: Array.from({ length: 60 }, (_, index) => ({
    id: index + 1,
    productVariant: {
      id: index + 11,
      name: `Product ${index + 1}`,
      sku: `P${index + 1}`,
      barcode: '',
    },
    unitOfMeasurement: unit,
    quantity: 2,
    totalPrice: 10,
    comment: null,
  })),
};

export const test = base.extend<{
  setDraft: (draft: LossDetails) => Promise<void>;
}>({
  setDraft: [
    async ({ context, request, baseURL }, use) => {
      const token = `loss-e2e-${randomUUID()}`;
      const endpoint = `http://127.0.0.1:3101/__test/sessions/${token}`;
      const setDraft = async (savedLoss: LossDetails) => {
        const response = await request.put(endpoint, {
          data: {
            saved: draftSupply,
            products,
            unit,
            savedLoss,
            warehouseStock: draftLoss.lossEntries.map(
              ({ productVariant, unitOfMeasurement }) => ({
                productVariant,
                unitOfMeasurement,
                quantity: 20,
                totalPrice: 100,
              })
            ),
          },
        });
        expect(response.ok()).toBeTruthy();
      };
      await setDraft(draftLoss);
      await context.addCookies([
        {
          name: 'ordero_access_token',
          value: token,
          url: baseURL,
          httpOnly: true,
          sameSite: 'Lax',
        },
      ]);
      try {
        await use(setDraft);
      } finally {
        await request.delete(endpoint);
      }
    },
    { auto: true },
  ],
});
export { expect };
