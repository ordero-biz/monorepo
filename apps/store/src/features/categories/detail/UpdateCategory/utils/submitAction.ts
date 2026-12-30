import {
  type UpdateCategoryFieldData,
  updateCategory,
} from '@/lib/client/api/categories';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import {
  type ApiErrorCodeMapping,
  mapApiFormError,
} from '@/lib/utils/form/error/mapApiFormError';
import type { UpdateCategoryFormValues } from './validations';

type UpdateCategoryFieldName = keyof UpdateCategoryFormValues;

const UPDATE_CATEGORY_FIELD_NAME_MAP: Record<string, UpdateCategoryFieldName> =
  {
    parentId: 'parentCategory',
  };

const getUpdateCategoryCodeMap = (
  isSelfParent: boolean
): Partial<Record<string, ApiErrorCodeMapping<UpdateCategoryFieldName>>> => ({
  [API_ERROR_CODES.CATEGORY_NAME_ALREADY_EXISTS]: 'name',
  [API_ERROR_CODES.INVALID_PARENT_CATEGORY]: isSelfParent
    ? {
        field: 'parentCategory',
        message: 'A category cannot be its own parent',
      }
    : 'parentCategory',
});

type SubmitUpdateCategoryArgs = {
  categoryId: string | number;
  submitData: UpdateCategoryFieldData;
};

export const submitUpdateCategory = async ({
  categoryId,
  submitData,
}: SubmitUpdateCategoryArgs) => {
  const result = await updateCategory({
    categoryId,
    ...submitData,
  });

  if (!result.ok) {
    const isSelfParent =
      submitData.parentId != null &&
      Number(submitData.parentId) === Number(categoryId);

    return {
      ok: false,
      error: mapApiFormError<UpdateCategoryFieldName>(result.error, {
        fieldNameMap: UPDATE_CATEGORY_FIELD_NAME_MAP,
        codeMap: getUpdateCategoryCodeMap(isSelfParent),
      }),
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
