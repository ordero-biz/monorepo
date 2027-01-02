import {
  type CreateInventoryCountData,
  createInventoryCount,
} from '@/lib/client/api/inventory-counts';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { INVENTORY_COUNT_STATUS } from '@/lib/domain/inventory-counts/constants';
import type { InventoryCountDetails } from '@/lib/domain/inventory-counts/types';
import { submitCreateInventoryCount } from './submitAction';

vi.mock('@/lib/client/api/inventory-counts', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/inventory-counts')>(
    '@/lib/client/api/inventory-counts'
  )),
  createInventoryCount: vi.fn(),
}));

const createInventoryCountMock = vi.mocked(createInventoryCount);

const submitData: CreateInventoryCountData = {
  warehouseId: 4,
  inventoryCountNumber: 'INV-001',
  status: INVENTORY_COUNT_STATUS.DRAFT,
  inventoryCountEntries: [],
};

const createdInventoryCount: InventoryCountDetails = {
  id: 9,
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  inventoryCountNumber: 'INV-001',
  status: INVENTORY_COUNT_STATUS.DRAFT,
  comment: null,
  startedAt: null,
  startedBy: null,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-12-05T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-05T10:00:00Z',
  updatedBy: 'owner@example.test',
  version: 0,
  inventoryCountEntries: [],
};

describe('submitCreateInventoryCount', () => {
  beforeEach(() => {
    createInventoryCountMock.mockReset();
  });

  it('submits prepared create data and returns the saved result', async () => {
    createInventoryCountMock.mockResolvedValue({
      ok: true,
      data: createdInventoryCount,
    });

    await expect(submitCreateInventoryCount(submitData)).resolves.toEqual({
      ok: true,
      data: createdInventoryCount,
    });
    expect(createInventoryCountMock).toHaveBeenCalledExactlyOnceWith(
      submitData
    );
  });

  it.each([
    [
      API_ERROR_CODES.INVENTORY_COUNT_NUMBER_ALREADY_EXISTS,
      {
        inventoryCountNumber:
          'An inventory count with this number already exists',
      },
    ],
    [
      API_ERROR_CODES.WAREHOUSE_NOT_ACTIVE,
      { warehouseId: 'Select an active warehouse' },
    ],
  ])('maps %s to its field', async (code, fieldErrors) => {
    createInventoryCountMock.mockResolvedValue({
      ok: false,
      error: { status: 409, code, message: 'Backend message' },
    });

    await expect(submitCreateInventoryCount(submitData)).resolves.toEqual({
      ok: false,
      error: { fieldErrors },
    });
  });

  it('keeps the backend message for errors without a field', async () => {
    createInventoryCountMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: 'INVENTORY_COUNT_PRODUCT_VARIANT_NOT_IN_STOCK',
        message: 'One or more selected product variants have no stock record.',
      },
    });

    await expect(submitCreateInventoryCount(submitData)).resolves.toEqual({
      ok: false,
      error: {
        formError:
          'One or more selected product variants have no stock record.',
      },
    });
  });
});
