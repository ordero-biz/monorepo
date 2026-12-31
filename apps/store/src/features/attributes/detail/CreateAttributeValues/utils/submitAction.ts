import {
  createAttributeValueWireFieldMapper,
  mapAttributeValuesRowConflictError,
} from '@/features/attributes/shared/errorMapping';
import { createAttributeValues } from '@/lib/client/api/attributes';
import {
  ATTRIBUTE_STATUS,
  ATTRIBUTE_VALUE_STATUS,
} from '@/lib/domain/attributes/constants';
import type { AttributeStatus } from '@/lib/domain/attributes/types';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';
import type {
  AttributeValueFormValue,
  CreateAttributeValuesFormValues,
} from './validations';

type SubmitCreateAttributeValuesArgs = {
  attributeId: string | number;
  attributeStatus: AttributeStatus;
  value: CreateAttributeValuesFormValues;
};

type NormalizeAttributeValuesArgs = {
  attributeStatus: AttributeStatus;
  attributeValues: AttributeValueFormValue[];
};

const normalizeAttributeValues = ({
  attributeStatus,
  attributeValues,
}: NormalizeAttributeValuesArgs) => {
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

export const submitCreateAttributeValues = async ({
  attributeId,
  attributeStatus,
  value,
}: SubmitCreateAttributeValuesArgs) => {
  const { normalizedValues, submittedFormIndices } = normalizeAttributeValues({
    attributeStatus,
    attributeValues: value.attributeValues,
  });
  const result = await createAttributeValues({
    attributeId,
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
        }),
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
