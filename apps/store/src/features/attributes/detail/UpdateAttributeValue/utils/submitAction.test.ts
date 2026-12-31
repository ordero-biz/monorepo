import { updateAttributeValue } from '@/lib/client/api/attributes';
import {
  API_ERROR_CODES,
  API_FIELD_ERROR_CODES,
} from '@/lib/constants/apiErrorCodes';
import {
  getAttributeValueUpdateChanges,
  submitUpdateAttributeValue,
} from './submitAction';

vi.mock('@/lib/client/api/attributes', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/attributes')>(
    '@/lib/client/api/attributes'
  )),
  updateAttributeValue: vi.fn(),
}));

const updateAttributeValueMock = vi.mocked(updateAttributeValue);

describe('submitUpdateAttributeValue', () => {
  beforeEach(() => {
    updateAttributeValueMock.mockReset();
  });

  it('normalizes form values before creating the update patch', () => {
    expect(
      getAttributeValueUpdateChanges({
        initialName: 'Blue',
        initialSortOrder: 0,
        formValue: {
          name: ' Navy ',
          sortOrder: 1,
        },
      })
    ).toEqual({
      name: 'Navy',
      sortOrder: 1,
    });
  });

  it('returns no patch when normalized form values are unchanged', () => {
    expect(
      getAttributeValueUpdateChanges({
        initialName: 'Blue',
        initialSortOrder: 0,
        formValue: {
          name: ' Blue ',
          sortOrder: 0,
        },
      })
    ).toBeUndefined();
  });

  it('transfers prepared attribute value update data', async () => {
    const attributeValue = {
      id: 3,
      name: 'Navy',
      sortOrder: 0,
      status: 'DRAFT' as const,
      createdAt: '2026-06-25T18:13:29.608Z',
    };
    updateAttributeValueMock.mockResolvedValue({
      ok: true,
      data: attributeValue,
    });

    await expect(
      submitUpdateAttributeValue({
        attributeValueId: 3,
        submitData: { name: 'Navy' },
      })
    ).resolves.toEqual({
      ok: true,
      data: attributeValue,
    });

    expect(updateAttributeValueMock).toHaveBeenCalledWith({
      attributeValueId: 3,
      name: 'Navy',
    });
  });

  it('maps known backend error codes to submit action errors', async () => {
    updateAttributeValueMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: API_ERROR_CODES.ATTRIBUTE_VALUE_MODIFICATION_NOT_ALLOWED,
        message: 'Conflict',
      },
    });

    await expect(
      submitUpdateAttributeValue({
        attributeValueId: 3,
        submitData: { name: 'Navy' },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        formError: 'Active attribute values cannot be edited',
      },
    });
  });

  it('maps ATTRIBUTE_VALUE_NAME_ALREADY_EXISTS to the name field error', async () => {
    updateAttributeValueMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: API_ERROR_CODES.ATTRIBUTE_VALUE_NAME_ALREADY_EXISTS,
        message: 'Attribute value with this name already exist.',
        details: { name: 'ValB' },
      },
    });

    await expect(
      submitUpdateAttributeValue({
        attributeValueId: 3,
        submitData: { name: 'ValB' },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          name: 'An attribute value with this name already exists',
        },
      },
    });
  });

  it('maps VALIDATION_ERROR details to field errors', async () => {
    updateAttributeValueMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        code: API_ERROR_CODES.VALIDATION_ERROR,
        message: 'Bad Request',
        details: {
          name: {
            code: API_FIELD_ERROR_CODES.ATTRIBUTE_VALUE_NAME_MUST_NOT_BE_BLANK,
          },
        },
      },
    });

    await expect(
      submitUpdateAttributeValue({
        attributeValueId: 3,
        submitData: { name: '' },
      })
    ).resolves.toEqual({
      ok: false,
      error: {
        fieldErrors: {
          name: 'Attribute value is required',
        },
      },
    });
  });
});
