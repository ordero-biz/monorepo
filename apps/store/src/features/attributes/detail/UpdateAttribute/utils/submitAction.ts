import {
  type UpdateAttributeFieldData,
  updateAttribute,
} from '@/lib/client/api/attributes';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { getChangedValues } from '@/lib/utils/form/comparison/getChangedValues';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';
import type { UpdateAttributeFormValues } from './validations';

type UpdateAttributeFieldName = keyof UpdateAttributeFormValues;

const UPDATE_ATTRIBUTE_CODE_MAP = {
  [API_ERROR_CODES.ATTRIBUTE_NAME_ALREADY_EXISTS]: 'name',
} as const;

type SubmitUpdateAttributeArgs = {
  attributeId: string | number;
  submitData: UpdateAttributeFieldData;
};

type GetAttributeUpdateChangesArgs = {
  formValue: UpdateAttributeFormValues;
  initialName: string;
};

const normalizeUpdateAttributeFormData = (data: UpdateAttributeFormValues) => ({
  name: data.name.trim(),
});

export const getAttributeUpdateChanges = ({
  formValue,
  initialName,
}: GetAttributeUpdateChangesArgs) =>
  getChangedValues({
    initialData: normalizeUpdateAttributeFormData({ name: initialName }),
    submitData: normalizeUpdateAttributeFormData(formValue),
  });

export const submitUpdateAttribute = async ({
  attributeId,
  submitData,
}: SubmitUpdateAttributeArgs) => {
  const result = await updateAttribute({
    attributeId,
    ...submitData,
  });

  if (!result.ok) {
    return {
      ok: false,
      error: mapApiFormError<UpdateAttributeFieldName>(result.error, {
        codeMap: UPDATE_ATTRIBUTE_CODE_MAP,
      }),
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
