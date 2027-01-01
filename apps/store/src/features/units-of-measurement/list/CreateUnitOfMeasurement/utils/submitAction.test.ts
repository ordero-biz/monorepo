import { createUnitOfMeasurement } from '@/lib/client/api/units-of-measurement';
import { UNIT_OF_MEASUREMENT_STATUS } from '@/lib/domain/units-of-measurement/constants';
import { submitCreateUnitOfMeasurement } from './submitAction';

vi.mock('@/lib/client/api/units-of-measurement', async () => ({
  ...(await vi.importActual<
    typeof import('@/lib/client/api/units-of-measurement')
  >('@/lib/client/api/units-of-measurement')),
  createUnitOfMeasurement: vi.fn(),
}));

const createUnitOfMeasurementMock = vi.mocked(createUnitOfMeasurement);

describe('submitCreateUnitOfMeasurement', () => {
  beforeEach(() => {
    createUnitOfMeasurementMock.mockReset();
  });

  it('normalizes form values before creating the unit of measurement', async () => {
    const unitOfMeasurement = {
      id: 1,
      status: UNIT_OF_MEASUREMENT_STATUS.ACTIVE,
      name: 'Kilogram',
      symbol: 'kg',
      comment: 'Weight unit',
    };
    createUnitOfMeasurementMock.mockResolvedValue({
      ok: true,
      data: unitOfMeasurement,
    });

    await expect(
      submitCreateUnitOfMeasurement({
        status: 'ACTIVE',
        name: ' Kilogram ',
        comment: ' Weight unit ',
      })
    ).resolves.toEqual({
      ok: true,
      data: unitOfMeasurement,
    });

    expect(createUnitOfMeasurementMock).toHaveBeenCalledWith({
      name: 'Kilogram',
      status: 'ACTIVE',
      comment: 'Weight unit',
    });
  });

  it('maps VALIDATION_ERROR field codes to fieldErrors without formError', async () => {
    createUnitOfMeasurementMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          name: { code: 'UNIT_OF_MEASUREMENT_NAME_MUST_NOT_BE_BLANK' },
        },
      },
    });

    await expect(
      submitCreateUnitOfMeasurement({
        status: 'ACTIVE',
        name: '',
        symbol: 'kg',
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: { name: 'Unit name is required' },
      },
    });
  });

  it('maps UNIT_OF_MEASUREMENT_NAME_ALREADY_EXISTS to the name field', async () => {
    createUnitOfMeasurementMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Unit of measurement with this name already exists.',
        code: 'UNIT_OF_MEASUREMENT_NAME_ALREADY_EXISTS',
        details: {},
      },
    });

    await expect(
      submitCreateUnitOfMeasurement({
        status: 'ACTIVE',
        name: 'Kilogram',
        symbol: 'kg',
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          name: 'A unit of measurement with this name already exists',
        },
      },
    });
  });

  it('maps DATA_INTEGRITY_VIOLATION to formError', async () => {
    createUnitOfMeasurementMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Request violates a database constraint.',
        code: 'DATA_INTEGRITY_VIOLATION',
      },
    });

    await expect(
      submitCreateUnitOfMeasurement({
        status: 'ACTIVE',
        name: 'Kilogram',
        symbol: 'kg',
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        formError:
          'The submitted values violate a data constraint. Please review your input and try again.',
      },
    });
  });
});
