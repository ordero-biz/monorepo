import {
  ATTRIBUTE_STATUS,
  ATTRIBUTE_VALUE_STATUS,
} from '@/lib/domain/attributes/constants';
import type { AttributeDropdown } from '@/lib/domain/attributes/types';
import type { ProductVariant } from '@/lib/domain/products/types';

export const mergeVariantAttributesWithDropdown = (
  attributes: AttributeDropdown[],
  availableAttributes?: AttributeDropdown[]
): AttributeDropdown[] => {
  if (!availableAttributes?.length) {
    return attributes;
  }

  const availableById = new Map(
    availableAttributes.map((attribute) => [attribute.id, attribute])
  );

  return attributes.map((attribute) => {
    const fromDropdown = availableById.get(attribute.id);

    if (!fromDropdown) {
      return attribute;
    }

    const existingValuesById = new Map(
      attribute.attributeValues.map((value) => [value.id, value])
    );
    const mergedValues = fromDropdown.attributeValues.map((dropdownValue) => {
      const existingValue = existingValuesById.get(dropdownValue.id);
      if (
        existingValue &&
        existingValue.status === ATTRIBUTE_VALUE_STATUS.ACTIVE &&
        dropdownValue.status !== ATTRIBUTE_VALUE_STATUS.ACTIVE
      ) {
        return existingValue;
      }

      return dropdownValue;
    });

    for (const existingValue of attribute.attributeValues) {
      if (!mergedValues.some((value) => value.id === existingValue.id)) {
        mergedValues.push(existingValue);
      }
    }

    const status =
      attribute.status === ATTRIBUTE_STATUS.ACTIVE &&
      fromDropdown.status !== ATTRIBUTE_STATUS.ACTIVE
        ? attribute.status
        : fromDropdown.status;

    return {
      ...fromDropdown,
      status,
      attributeValues: mergedValues,
    };
  });
};

export const buildVariantAttributesFromVariant = (
  variant: ProductVariant,
  availableAttributes?: AttributeDropdown[]
): AttributeDropdown[] => {
  const availableById = new Map(
    (availableAttributes ?? []).map((attribute) => [attribute.id, attribute])
  );
  const resolvedById = new Map<number, AttributeDropdown>();

  for (const {
    attribute,
    attributeValue,
  } of variant.productVariantAttributeValues) {
    const existing = resolvedById.get(attribute.id);
    const fromDropdown = availableById.get(attribute.id);

    if (existing) {
      if (
        !existing.attributeValues.some(
          (value) => value.id === attributeValue.id
        )
      ) {
        existing.attributeValues.push({
          ...attributeValue,
          status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
        });
      }
      continue;
    }

    if (fromDropdown) {
      const hasCurrentValue = fromDropdown.attributeValues.some(
        (value) => value.id === attributeValue.id
      );

      resolvedById.set(attribute.id, {
        ...fromDropdown,
        attributeValues: hasCurrentValue
          ? [...fromDropdown.attributeValues]
          : [
              ...fromDropdown.attributeValues,
              {
                ...attributeValue,
                status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
              },
            ],
      });
      continue;
    }

    resolvedById.set(attribute.id, {
      ...attribute,
      status: ATTRIBUTE_STATUS.ACTIVE,
      attributeValues: [
        {
          ...attributeValue,
          status: ATTRIBUTE_VALUE_STATUS.ACTIVE,
        },
      ],
    });
  }

  return Array.from(resolvedById.values());
};
