import { createSupplier } from '@/lib/client/api/suppliers';
import {
  API_ERROR_CODES,
  API_FIELD_ERROR_CODES,
} from '@/lib/constants/apiErrorCodes';
import { SUPPLIER_STATUS } from '@/lib/domain/suppliers/constants';
import { submitCreateSupplier } from './submitAction';

vi.mock('@/lib/client/api/suppliers', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/suppliers')>(
    '@/lib/client/api/suppliers'
  )),
  createSupplier: vi.fn(),
}));

const createSupplierMock = vi.mocked(createSupplier);

describe('submitCreateSupplier', () => {
  beforeEach(() => {
    createSupplierMock.mockReset();
  });

  it('normalizes form values before creating the supplier', async () => {
    const supplier = {
      id: 1,
      name: 'Fresh Farms',
      status: SUPPLIER_STATUS.DRAFT,
      email: 'orders@fresh.example',
      phone: '+1 555 0100',
      address: '123 Market St',
      comment: 'Preferred produce supplier',
    };
    createSupplierMock.mockResolvedValue({
      ok: true,
      data: supplier,
    });

    await expect(
      submitCreateSupplier({
        name: ' Fresh Farms ',
        status: SUPPLIER_STATUS.DRAFT,
        email: ' orders@fresh.example ',
        phone: ' +1 555 0100 ',
        address: ' 123 Market St ',
        comment: ' Preferred produce supplier ',
      })
    ).resolves.toEqual({
      ok: true,
      data: supplier,
    });

    expect(createSupplierMock).toHaveBeenCalledWith({
      name: 'Fresh Farms',
      status: SUPPLIER_STATUS.DRAFT,
      email: 'orders@fresh.example',
      phone: '+1 555 0100',
      address: '123 Market St',
      comment: 'Preferred produce supplier',
    });
  });

  it('maps SUPPLIER_NAME_ALREADY_EXISTS to the name field error', async () => {
    createSupplierMock.mockResolvedValue({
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
      submitCreateSupplier({
        name: 'Fresh Farms',
        status: SUPPLIER_STATUS.DRAFT,
        email: 'orders@fresh.example',
        phone: '+1 555 0100',
        address: '123 Market St',
        comment: '',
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
    createSupplierMock.mockResolvedValue({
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
      submitCreateSupplier({
        name: '',
        status: SUPPLIER_STATUS.DRAFT,
        email: '',
        phone: '',
        address: '',
        comment: '',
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

  it('maps DATA_INTEGRITY_VIOLATION to a form-level toast error', async () => {
    createSupplierMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: API_ERROR_CODES.DATA_INTEGRITY_VIOLATION,
        message: 'Request violates a database constraint.',
      },
    });

    await expect(
      submitCreateSupplier({
        name: 'a'.repeat(300),
        status: SUPPLIER_STATUS.DRAFT,
        email: '',
        phone: '',
        address: '',
        comment: '',
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        formError:
          'The submitted values violate a data constraint. Please review your input and try again.',
      },
    });
  });

  it('omits blank optional fields from the create request', async () => {
    createSupplierMock.mockResolvedValue({
      ok: true,
      data: {
        id: 1,
        name: 'Fresh Farms',
        status: SUPPLIER_STATUS.DRAFT,
        email: '',
        phone: '',
        address: '',
        comment: '',
      },
    });

    await submitCreateSupplier({
      name: 'Fresh Farms',
      status: SUPPLIER_STATUS.DRAFT,
      email: '',
      phone: '',
      address: '',
      comment: '',
    });

    expect(createSupplierMock).toHaveBeenCalledWith({
      name: 'Fresh Farms',
      status: SUPPLIER_STATUS.DRAFT,
    });
  });
});
