import {
  type UpdateAttributeValueFieldData,
  updateAttributeValue,
} from '@/lib/client/api/attributes';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { getChangedValues } from '@/lib/utils/form/comparison/getChangedValues';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';
import type { UpdateAttributeValueFormValues } from './validations';

type UpdateAttributeValueFieldName = keyof UpdateAttributeValueFormValues;

const UPDATE_ATTRIBUTE_VALUE_CODE_MAP = {
  [API_ERROR_CODES.ATTRIBUTE_VALUE_NAME_ALREADY_EXISTS]: 'name',
} as const;

type SubmitUpdateAttributeValueArgs = {
  attributeValueId: string | number;
  submitData: UpdateAttributeValueFieldData;
};

type GetAttributeValueUpdateChangesArgs = {
  formValue: UpdateAttributeValueFormValues;
  initialName: string;
  initialSortOrder: number;
};

const normalizeUpdateAttributeValueFormData = (
  data: UpdateAttributeValueFormValues
) => ({
  name: data.name.trim(),
  sortOrder: data.sortOrder,
});

export const getAttributeValueUpdateChanges = ({
  formValue,
  initialName,
  initialSortOrder,
}: GetAttributeValueUpdateChangesArgs) =>
  getChangedValues({
    initialData: normalizeUpdateAttributeValueFormData({
      name: initialName,
      sortOrder: initialSortOrder,
    }),
    submitData: normalizeUpdateAttributeValueFormData(formValue),
  });

export const submitUpdateAttributeValue = async ({
  attributeValueId,
  submitData,
}: SubmitUpdateAttributeValueArgs) => {
  const result = await updateAttributeValue({
    attributeValueId,
    ...submitData,
  });

  if (!result.ok) {
    return {
      ok: false,
      error: mapApiFormError<UpdateAttributeValueFieldName>(result.error, {
        codeMap: UPDATE_ATTRIBUTE_VALUE_CODE_MAP,
      }),
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
