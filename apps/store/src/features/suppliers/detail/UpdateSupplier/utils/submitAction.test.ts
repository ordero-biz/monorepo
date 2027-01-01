import { updateSupplier } from '@/lib/client/api/suppliers';
import {
  API_ERROR_CODES,
  API_FIELD_ERROR_CODES,
} from '@/lib/constants/apiErrorCodes';
import { SUPPLIER_STATUS } from '@/lib/domain/suppliers/constants';
import { submitUpdateSupplier } from './submitAction';

vi.mock('@/lib/client/api/suppliers', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/suppliers')>(
    '@/lib/client/api/suppliers'
  )),
  updateSupplier: vi.fn(),
}));

const updateSupplierMock = vi.mocked(updateSupplier);

const supplier = {
  id: 1,
  name: 'Fresh Farms',
  status: SUPPLIER_STATUS.DRAFT,
  email: 'orders@fresh.example',
  phone: '+1 555 0100',
  address: '123 Market St',
  comment: 'Preferred produce supplier',
};

describe('submitUpdateSupplier', () => {
  beforeEach(() => {
    updateSupplierMock.mockReset();
  });

  it('submits the normalized changed fields', async () => {
    updateSupplierMock.mockResolvedValue({
      ok: true,
      data: {
        ...supplier,
        name: 'Fresh Farms Updated',
      },
    });

    await expect(
      submitUpdateSupplier({
        supplierId: 1,
        submitData: {
          name: 'Fresh Farms Updated',
        },
      })
    ).resolves.toEqual({
      ok: true,
      data: {
        ...supplier,
        name: 'Fresh Farms Updated',
      },
    });

    expect(updateSupplierMock).toHaveBeenCalledWith({
      supplierId: 1,
      name: 'Fresh Farms Updated',
    });
  });

  it('maps SUPPLIER_NAME_ALREADY_EXISTS to the name field error', async () => {
    updateSupplierMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: API_ERROR_CODES.SUPPLIER_NAME_ALREADY_EXISTS,
        message: 'Supplier with this name already exists.',
        details: {
          name: 'Fresh Farms',
        },
      },
    });

    await expect(
      submitUpdateSupplier({
        supplierId: 1,
        submitData: {
          name: 'Fresh Farms',
        },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          name: 'A supplier with this name already exists',
        },
      },
    });
  });

  it('maps VALIDATION_ERROR details to field errors', async () => {
    updateSupplierMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        code: API_ERROR_CODES.VALIDATION_ERROR,
        message: 'Bad Request',
        details: {
          name: {
            code: API_FIELD_ERROR_CODES.SUPPLIER_NAME_MUST_NOT_BE_BLANK,
          },
        },
      },
    });

    await expect(
      submitUpdateSupplier({
        supplierId: 1,
        submitData: {
          name: '',
        },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          name: 'Supplier name is required',
        },
      },
    });
  });

  it('maps SUPPLIER_MODIFICATION_NOT_ALLOWED to a form-level toast error', async () => {
    updateSupplierMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: API_ERROR_CODES.SUPPLIER_MODIFICATION_NOT_ALLOWED,
        message:
          "Supplier's name or status cannot be modified after it has been activated.",
      },
    });

    await expect(
      submitUpdateSupplier({
        supplierId: 1,
        submitData: {
          name: 'Fresh Farms Updated',
        },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        formError: 'Cannot edit name or status of an active supplier',
      },
    });
  });
});
