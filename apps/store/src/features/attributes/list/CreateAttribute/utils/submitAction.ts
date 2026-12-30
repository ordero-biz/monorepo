import {
  createAttributeValueWireFieldMapper,
  mapAttributeValuesRowConflictError,
} from '@/features/attributes/shared/errorMapping';
import { createAttribute } from '@/lib/client/api/attributes';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import {
  ATTRIBUTE_STATUS,
  ATTRIBUTE_VALUE_STATUS,
} from '@/lib/domain/attributes/constants';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';
import type {
  AttributeValueFormValue,
  CreateAttributeFormValues,
} from './validations';

const CREATE_ATTRIBUTE_CODE_MAP = {
  [API_ERROR_CODES.ATTRIBUTE_NAME_ALREADY_EXISTS]: 'name',
} as const;

const normalizeAttributeValues = ({
  attributeStatus,
  attributeValues,
}: {
  attributeStatus: CreateAttributeFormValues['status'];
  attributeValues: AttributeValueFormValue[];
}) => {
  const submittedFormIndices: number[] = [];
  const normalizedValues = attributeValues.flatMap((attributeValue, index) => {
    const trimmedName = attributeValue.value.trim();

    if (!trimmedName) {
      return [];
    }

    submittedFormIndices.push(index);

    return [
      {
        name: trimmedName,
        sortOrder: 0,
        status:
          attributeStatus === ATTRIBUTE_STATUS.DRAFT
            ? ATTRIBUTE_VALUE_STATUS.DRAFT
            : attributeValue.status,
      },
    ];
  });

  return { normalizedValues, submittedFormIndices };
};

export const submitCreateAttribute = async (
  value: CreateAttributeFormValues
) => {
  const { normalizedValues, submittedFormIndices } = normalizeAttributeValues({
    attributeStatus: value.status,
    attributeValues: value.attributeValues,
  });
  const result = await createAttribute({
    name: value.name.trim(),
    sortOrder: 0,
    status: value.status,
    attributeValues: normalizedValues,
  });

  if (!result.ok) {
    const rowConflictError = mapAttributeValuesRowConflictError(
      result.error,
      value.attributeValues
    );

    return {
      ok: false,
      error:
        rowConflictError ??
        mapApiFormError(result.error, {
          fieldNameMap:
            createAttributeValueWireFieldMapper(submittedFormIndices),
          codeMap: CREATE_ATTRIBUTE_CODE_MAP,
        }),
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
