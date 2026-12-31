import type { ApiError } from '@ordero/api-types';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import type { MappedFormApiError } from '@/lib/utils/form/error/mapApiFormError';

type AttributeValueRow = {
  value: string;
};

export const createAttributeValueWireFieldMapper =
  (submittedFormIndices: number[]) => (wireField: string) =>
    wireField.replace(
      /^attributeValues\[(\d+)\]\.(name|status)$/,
      (match, rawIndex: string, property: string) => {
        const formIndex = submittedFormIndices[Number(rawIndex)];

        if (formIndex === undefined) {
          return match;
        }

        const mappedProperty = property === 'name' ? 'value' : property;

        return `attributeValues[${formIndex}].${mappedProperty}`;
      }
    );

const parseSingleConflictName = (raw: unknown): Set<string> => {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    return trimmed ? new Set([trimmed]) : new Set();
  }

  return new Set();
};

const parseMultipleConflictNames = (
  raw: unknown,
  attributeValues: AttributeValueRow[]
): Set<string> => {
  if (Array.isArray(raw)) {
    return new Set(
      raw
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter(Boolean)
    );
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim();

    if (!trimmed) {
      return new Set();
    }

    // Prefer an exact match before comma-splitting so a single value containing a comma isn't misattributed.
    if (attributeValues.some((row) => row.value.trim() === trimmed)) {
      return new Set([trimmed]);
    }

    return new Set(
      trimmed
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    );
  }

  return new Set();
};

export const mapAttributeValuesRowConflictError = (
  error: ApiError,
  attributeValues: AttributeValueRow[]
): MappedFormApiError | undefined => {
  if (
    error.code === API_ERROR_CODES.ATTRIBUTE_VALUE_NAME_DUPLICATED_IN_REQUEST
  ) {
    const duplicatedNames = parseSingleConflictName(error.details?.name);

    if (duplicatedNames.size === 0) {
      return undefined;
    }

    const fieldErrors: Record<string, string> = {};

    attributeValues.forEach((row, index) => {
      if (duplicatedNames.has(row.value.trim())) {
        fieldErrors[`attributeValues[${index}].value`] =
          'Duplicate attribute value';
      }
    });

    return Object.keys(fieldErrors).length > 0 ? { fieldErrors } : undefined;
  }

  if (error.code === API_ERROR_CODES.ATTRIBUTE_VALUE_NAME_ALREADY_EXISTS) {
    const existingNames =
      error.details?.names !== undefined
        ? parseMultipleConflictNames(error.details.names, attributeValues)
        : parseSingleConflictName(error.details?.name);

    if (existingNames.size === 0) {
      return undefined;
    }

    const fieldErrors: Record<string, string> = {};

    attributeValues.forEach((row, index) => {
      if (existingNames.has(row.value.trim())) {
        fieldErrors[`attributeValues[${index}].value`] =
          'An attribute value with this name already exists';
      }
    });

    return Object.keys(fieldErrors).length > 0 ? { fieldErrors } : undefined;
  }

  return undefined;
};
