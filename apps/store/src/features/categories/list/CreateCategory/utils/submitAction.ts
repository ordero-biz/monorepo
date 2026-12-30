import { createCategory } from '@/lib/client/api/categories';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import {
  type ApiErrorCodeMapping,
  mapApiFormError,
} from '@/lib/utils/form/error/mapApiFormError';
import type { CreateCategoryFormValues } from './validations';

type CreateCategoryFieldName = keyof CreateCategoryFormValues;

const CREATE_CATEGORY_FIELD_NAME_MAP: Record<string, CreateCategoryFieldName> =
  {
    parentId: 'parentCategory',
  };

const CREATE_CATEGORY_CODE_MAP: Partial<
  Record<string, ApiErrorCodeMapping<CreateCategoryFieldName>>
> = {
  [API_ERROR_CODES.CATEGORY_NAME_ALREADY_EXISTS]: 'name',
  [API_ERROR_CODES.ACTIVE_CATEGORY_REQUIRES_ACTIVE_PARENT]: {
    field: 'status',
    message:
      'Activate the parent category first, or save this category as a draft',
  },
  [API_ERROR_CODES.CATEGORY_NOT_FOUND]: {
    field: 'parentCategory',
    message: 'Selected parent category no longer exists',
  },
};

const normalizeCreateCategoryFormData = (data: CreateCategoryFormValues) => {
  const parentId = data.parentCategory?.id;

  return {
    name: data.name.trim(),
    status: data.status,
    ...(parentId !== undefined ? { parentId } : {}),
  };
};

export const submitCreateCategory = async (value: CreateCategoryFormValues) => {
  const normalizedFormData = normalizeCreateCategoryFormData(value);
  const result = await createCategory(normalizedFormData);

  if (!result.ok) {
    return {
      ok: false,
      error: mapApiFormError<CreateCategoryFieldName>(result.error, {
        fieldNameMap: CREATE_CATEGORY_FIELD_NAME_MAP,
        codeMap: CREATE_CATEGORY_CODE_MAP,
      }),
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
