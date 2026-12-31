import { createWarehouse } from '@/lib/client/api/warehouses';
import {
  API_ERROR_CODES,
  API_FIELD_ERROR_CODES,
} from '@/lib/constants/apiErrorCodes';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { submitCreateWarehouse } from './submitAction';

vi.mock('@/lib/client/api/warehouses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/warehouses')>(
    '@/lib/client/api/warehouses'
  )),
  createWarehouse: vi.fn(),
}));

const createWarehouseMock = vi.mocked(createWarehouse);

describe('submitCreateWarehouse', () => {
  beforeEach(() => {
    createWarehouseMock.mockReset();
  });

  it('normalizes form values before creating the warehouse', async () => {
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
    createWarehouseMock.mockResolvedValue({
      ok: true,
      data: warehouse,
    });

    await expect(
      submitCreateWarehouse({
        name: ' Main Warehouse ',
        address: ' 123 Commerce Ave ',
        comment: ' Primary stock location ',
        status: WAREHOUSE_STATUS.ACTIVE,
      })
    ).resolves.toEqual({
      ok: true,
      data: warehouse,
    });

    expect(createWarehouseMock).toHaveBeenCalledWith({
      name: 'Main Warehouse',
      address: '123 Commerce Ave',
      comment: 'Primary stock location',
      status: WAREHOUSE_STATUS.ACTIVE,
    });
  });

  it('maps WAREHOUSE_NAME_ALREADY_EXISTS to the name field error', async () => {
    createWarehouseMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: API_ERROR_CODES.WAREHOUSE_NAME_ALREADY_EXISTS,
        message: 'Warehouse with this name already exists.',
        details: {
          name: 'Main Warehouse',
        },
      },
    });

    await expect(
      submitCreateWarehouse({
        name: 'Main Warehouse',
        address: '123 Commerce Ave',
        comment: '',
        status: WAREHOUSE_STATUS.DRAFT,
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
    createWarehouseMock.mockResolvedValue({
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
      submitCreateWarehouse({
        name: '',
        address: '',
        comment: '',
        status: WAREHOUSE_STATUS.DRAFT,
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

  it('maps DATA_INTEGRITY_VIOLATION to a form-level toast error', async () => {
    createWarehouseMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: API_ERROR_CODES.DATA_INTEGRITY_VIOLATION,
        message: 'Request violates a database constraint.',
      },
    });

    await expect(
      submitCreateWarehouse({
        name: 'a'.repeat(300),
        address: '',
        comment: '',
        status: WAREHOUSE_STATUS.DRAFT,
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        formError:
          'The submitted values violate a data constraint. Please review your input and try again.',
      },
    });
  });

  it('omits a blank optional address from the create request', async () => {
    createWarehouseMock.mockResolvedValue({
      ok: true,
      data: {
        address: null,
        phone: null,
        status: WAREHOUSE_STATUS.DRAFT,
        totalItemQuantity: 0,
        totalPrice: 0,
        id: 1,
        name: 'Main Warehouse',
        comment: '',
      },
    });

    await submitCreateWarehouse({
      name: 'Main Warehouse',
      address: '',
      comment: '',
      status: WAREHOUSE_STATUS.DRAFT,
    });

    expect(createWarehouseMock).toHaveBeenCalledWith({
      name: 'Main Warehouse',
      comment: '',
      status: WAREHOUSE_STATUS.DRAFT,
    });
  });
});
