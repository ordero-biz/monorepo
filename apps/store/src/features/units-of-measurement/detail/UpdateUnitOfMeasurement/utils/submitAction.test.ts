import { updateUnitOfMeasurement } from '@/lib/client/api/units-of-measurement';
import { UNIT_OF_MEASUREMENT_STATUS } from '@/lib/domain/units-of-measurement/constants';
import { submitUpdateUnitOfMeasurement } from './submitAction';

vi.mock('@/lib/client/api/units-of-measurement', async () => ({
  ...(await vi.importActual<
    typeof import('@/lib/client/api/units-of-measurement')
  >('@/lib/client/api/units-of-measurement')),
  updateUnitOfMeasurement: vi.fn(),
}));

const updateUnitOfMeasurementMock = vi.mocked(updateUnitOfMeasurement);

describe('submitUpdateUnitOfMeasurement', () => {
  beforeEach(() => {
    updateUnitOfMeasurementMock.mockReset();
  });

  it('forwards changed fields when updating the unit of measurement', async () => {
    const unitOfMeasurement = {
      id: 1,
      status: UNIT_OF_MEASUREMENT_STATUS.ACTIVE,
      name: 'Gram',
      symbol: 'g',
      comment: 'Metric weight',
    };
    updateUnitOfMeasurementMock.mockResolvedValue({
      ok: true,
      data: unitOfMeasurement,
    });

    await expect(
      submitUpdateUnitOfMeasurement({
        unitOfMeasurementId: 1,
        submitData: {
          name: 'Gram',
          symbol: null,
        },
      })
    ).resolves.toEqual({
      ok: true,
      data: unitOfMeasurement,
    });

    expect(updateUnitOfMeasurementMock).toHaveBeenCalledWith({
      unitOfMeasurementId: 1,
      name: 'Gram',
      symbol: null,
    });
  });

  it('maps VALIDATION_ERROR field codes to fieldErrors without formError', async () => {
    updateUnitOfMeasurementMock.mockResolvedValue({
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
      submitUpdateUnitOfMeasurement({
        unitOfMeasurementId: 1,
        submitData: {
          name: '',
        },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: { name: 'Unit name is required' },
      },
    });
  });

  it('maps UNIT_OF_MEASUREMENT_NAME_ALREADY_EXISTS to the name field', async () => {
    updateUnitOfMeasurementMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Unit of measurement with this name already exists.',
        code: 'UNIT_OF_MEASUREMENT_NAME_ALREADY_EXISTS',
        details: {},
      },
    });

    await expect(
      submitUpdateUnitOfMeasurement({
        unitOfMeasurementId: 1,
        submitData: {
          name: 'Piece',
        },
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

  it('maps UNIT_OF_MEASUREMENT_MODIFICATION_NOT_ALLOWED to formError', async () => {
    updateUnitOfMeasurementMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Cannot edit name or status of an active unit of measurement.',
        code: 'UNIT_OF_MEASUREMENT_MODIFICATION_NOT_ALLOWED',
      },
    });

    await expect(
      submitUpdateUnitOfMeasurement({
        unitOfMeasurementId: 1,
        submitData: {
          name: 'Gram',
        },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        formError:
          'Cannot edit name or status of an active unit of measurement',
      },
    });
  });

  it('maps DATA_INTEGRITY_VIOLATION to formError', async () => {
    updateUnitOfMeasurementMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Request violates a database constraint.',
        code: 'DATA_INTEGRITY_VIOLATION',
      },
    });

    await expect(
      submitUpdateUnitOfMeasurement({
        unitOfMeasurementId: 1,
        submitData: {
          symbol: 'S'.repeat(300),
        },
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
