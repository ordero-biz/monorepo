import type {
  AttributeDropdown,
  AttributeValue,
} from '@/lib/domain/attributes/types';

type SyncAttributeValuesArgs = {
  attributes: AttributeDropdown[];
  attributeId: number;
  values: AttributeValue[];
};

export const syncAttributeValues = ({
  attributes,
  attributeId,
  values,
}: SyncAttributeValuesArgs) => {
  const valuesById = new Map(values.map((value) => [value.id, value]));

  return attributes.map((item) =>
    item.id === attributeId
      ? {
          ...item,
          attributeValues: item.attributeValues.map(
            (value) => valuesById.get(value.id) ?? value
          ),
        }
      : item
  );
};
