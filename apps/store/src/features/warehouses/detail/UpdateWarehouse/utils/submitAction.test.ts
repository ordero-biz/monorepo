import { updateWarehouse } from '@/lib/client/api/warehouses';
import {
  API_ERROR_CODES,
  API_FIELD_ERROR_CODES,
} from '@/lib/constants/apiErrorCodes';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { submitUpdateWarehouse } from './submitAction';

vi.mock('@/lib/client/api/warehouses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/warehouses')>(
    '@/lib/client/api/warehouses'
  )),
  updateWarehouse: vi.fn(),
}));

const updateWarehouseMock = vi.mocked(updateWarehouse);

const warehouse = {
  phone: null,
  status: WAREHOUSE_STATUS.DRAFT,
  totalItemQuantity: 0,
  totalPrice: 0,
  id: 1,
  name: 'Main Warehouse',
  address: '123 Commerce Ave',
  comment: 'Primary stock location',
};

describe('submitUpdateWarehouse', () => {
  beforeEach(() => {
    updateWarehouseMock.mockReset();
  });

  it('submits only the changed normalized fields', async () => {
    updateWarehouseMock.mockResolvedValue({
      ok: true,
      data: {
        ...warehouse,
        name: 'Central Warehouse',
      },
    });

    await expect(
      submitUpdateWarehouse({
        warehouseId: 1,
        submitData: { name: 'Central Warehouse' },
      })
    ).resolves.toEqual({
      ok: true,
      data: {
        ...warehouse,
        name: 'Central Warehouse',
      },
    });

    expect(updateWarehouseMock).toHaveBeenCalledWith({
      warehouseId: 1,
      name: 'Central Warehouse',
    });
  });

  it('maps WAREHOUSE_NAME_ALREADY_EXISTS to the name field error', async () => {
    updateWarehouseMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: API_ERROR_CODES.WAREHOUSE_NAME_ALREADY_EXISTS,
        message: 'Warehouse with this name already exists.',
        details: {
          name: 'Central Warehouse',
        },
      },
    });

    await expect(
      submitUpdateWarehouse({
        warehouseId: 1,
        submitData: { name: 'Central Warehouse' },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          name: 'A warehouse with this name already exists',
        },
      },
    });
  });

  it('maps VALIDATION_ERROR details to field errors', async () => {
    updateWarehouseMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        code: API_ERROR_CODES.VALIDATION_ERROR,
        message: 'Bad Request',
        details: {
          name: {
            code: API_FIELD_ERROR_CODES.WAREHOUSE_NAME_MUST_NOT_BE_BLANK,
          },
        },
      },
    });

    await expect(
      submitUpdateWarehouse({
        warehouseId: 1,
        submitData: { name: '' },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          name: 'Warehouse name is required',
        },
      },
    });
  });

  it('maps WAREHOUSE_MODIFICATION_NOT_ALLOWED to a form-level toast error', async () => {
    updateWarehouseMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: API_ERROR_CODES.WAREHOUSE_MODIFICATION_NOT_ALLOWED,
        message:
          "Warehouse's name or status cannot be modified after it has been activated.",
      },
    });

    await expect(
      submitUpdateWarehouse({
        warehouseId: 1,
        submitData: { name: 'Central Warehouse' },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        formError: 'Cannot edit name or status of an active warehouse',
      },
    });
  });
});
