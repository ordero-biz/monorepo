import {
  API_ERROR_CODES,
  API_FIELD_ERROR_CODES,
} from '@/lib/constants/apiErrorCodes';
import {
  applyMountedFormErrors,
  mapApiFormError,
  splitMountedFormErrors,
} from './mapApiFormError';

describe('mapApiFormError', () => {
  it('maps VALIDATION_ERROR details to form fields without a generic toast', () => {
    expect(
      mapApiFormError<'name' | 'parentCategory' | 'status'>(
        {
          status: 400,
          message: 'Bad Request',
          code: API_ERROR_CODES.VALIDATION_ERROR,
          details: {
            name: {
              code: API_FIELD_ERROR_CODES.CATEGORY_NAME_MUST_NOT_BE_BLANK,
            },
          },
        },
        {
          fieldNameMap: {
            parentId: 'parentCategory',
          },
        }
      )
    ).toEqual({
      fieldErrors: {
        name: 'Category name is required',
      },
    });
  });

  it('maps wire field names through fieldNameMap', () => {
    expect(
      mapApiFormError<'name' | 'parentCategory'>(
        {
          status: 400,
          message: 'Bad Request',
          code: API_ERROR_CODES.VALIDATION_ERROR,
          details: {
            parentId: { code: 'UNKNOWN_PARENT_ERROR' },
          },
        },
        {
          fieldNameMap: {
            parentId: 'parentCategory',
          },
        }
      )
    ).toEqual({
      fieldErrors: {
        parentCategory: 'This field needs attention.',
      },
    });
  });

  it('maps wire field names through a fieldNameMap function for indexed paths', () => {
    expect(
      mapApiFormError(
        {
          status: 400,
          message: 'Bad Request',
          code: API_ERROR_CODES.VALIDATION_ERROR,
          details: {
            'attributeValues[0].name': {
              code: API_FIELD_ERROR_CODES.ATTRIBUTE_VALUE_NAME_MUST_NOT_BE_BLANK,
            },
          },
        },
        {
          fieldNameMap: (wireField) =>
            wireField.replace(/^(attributeValues\[\d+\])\.name$/, '$1.value'),
        }
      )
    ).toEqual({
      fieldErrors: {
        'attributeValues[0].value': 'Attribute value is required',
      },
    });
  });

  it('maps domain conflict codes configured in codeMap to target fields without a redundant toast', () => {
    expect(
      mapApiFormError<'name' | 'status'>(
        {
          status: 409,
          message: 'Category with this name already exists.',
          code: API_ERROR_CODES.CATEGORY_NAME_ALREADY_EXISTS,
          details: { name: 'Coffee & Tea' },
        },
        {
          codeMap: {
            [API_ERROR_CODES.CATEGORY_NAME_ALREADY_EXISTS]: 'name',
            [API_ERROR_CODES.ACTIVE_CATEGORY_REQUIRES_ACTIVE_PARENT]: 'status',
          },
        }
      )
    ).toEqual({
      fieldErrors: {
        name: 'A category with this name already exists',
      },
    });
  });

  it('uses a non-field-referencing fallback when VALIDATION_ERROR has no mappable field details', () => {
    expect(
      mapApiFormError({
        status: 400,
        message: 'Bad Request',
        code: API_ERROR_CODES.VALIDATION_ERROR,
      })
    ).toEqual({
      formError: 'Please review your input and try again.',
    });
  });

  it('maps unmapped domain or integrity errors to formError using API_ERROR_MESSAGES', () => {
    expect(
      mapApiFormError({
        status: 409,
        message: 'Request violates a database constraint.',
        code: API_ERROR_CODES.DATA_INTEGRITY_VIOLATION,
      })
    ).toEqual({
      formError:
        'The submitted values violate a data constraint. Please review your input and try again.',
    });
  });
});

describe('splitMountedFormErrors', () => {
  it('surfaces unmounted or unrendered validation fields as formError instead of dropping them silently', () => {
    const formApi = {
      fieldInfo: {
        name: { instance: {} },
        status: { instance: {} },
      },
    };

    expect(
      splitMountedFormErrors(formApi, {
        fieldErrors: {
          parentCategory: 'Parent category is invalid.',
          sortOrder: 'Sort order is invalid.',
        },
      })
    ).toEqual({
      formError: 'Parent category is invalid. Sort order is invalid.',
    });

    expect(
      splitMountedFormErrors(formApi, {
        fieldErrors: {
          name: 'Category name is required',
          sortOrder: 'This field needs attention.',
        },
      })
    ).toEqual({
      fieldErrors: {
        name: 'Category name is required',
      },
      formError: 'Please review your input and try again.',
    });
  });

  it('keeps fieldErrors intact when no fields are mounted (hook-only tests)', () => {
    expect(
      splitMountedFormErrors(
        { fieldInfo: {} },
        {
          fieldErrors: {
            name: 'Category name is required',
          },
        }
      )
    ).toEqual({
      fieldErrors: {
        name: 'Category name is required',
      },
    });
  });
});

describe('applyMountedFormErrors', () => {
  it('writes mounted field errors to the form and notifies only when formError is present', () => {
    const setErrorMap = vi.fn();
    const onFormError = vi.fn();
    const formApi = {
      fieldInfo: { name: { instance: {} } },
      setErrorMap,
    };

    applyMountedFormErrors(
      formApi,
      { fieldErrors: { name: 'Category name is required' } },
      onFormError
    );

    expect(setErrorMap).toHaveBeenCalledWith({
      onSubmit: { fields: { name: 'Category name is required' } },
    });
    expect(onFormError).not.toHaveBeenCalled();

    setErrorMap.mockClear();

    applyMountedFormErrors(
      formApi,
      { fieldErrors: { parentCategory: 'Parent is invalid.' } },
      onFormError
    );

    expect(setErrorMap).toHaveBeenCalledWith({
      onSubmit: { fields: {} },
    });
    expect(onFormError).toHaveBeenCalledWith('Parent is invalid.');
  });
});
