import {
  type ErrorChannels,
  entryMessage,
  isEntryErrors,
} from '@/lib/components/EditableCollection';

import type { CreateProductVariantValues } from '../types';

export const productVariantDetailFields = [
  'attributeValueIds',
  'description',
] as const;
const controlOrder = [
  'name',
  'sku',
  'barcode',
  'unitOfMeasurement',
  'status',
  ...productVariantDetailFields,
] as const satisfies readonly (keyof CreateProductVariantValues)[];

export const variantControlId = (
  index: number,
  field: keyof CreateProductVariantValues
) => `product-variant-${index}-${field}`;

// Look up the live error after the virtual row and any expanded details mount.
export const firstInvalidVariantControlId = (
  index: number,
  errors: ErrorChannels
) => {
  const field = controlOrder.find((key) =>
    entryMessage(errors, `${index}.${key}`)
  );
  return field ? variantControlId(index, field) : undefined;
};

export const getInvalidProductVariantIndexes = (
  errors: ErrorChannels,
  fields: readonly string[]
) => {
  const indexes = new Set<number>();
  for (const channel of [errors.onChange, errors.onSubmit]) {
    if (!isEntryErrors(channel)) continue;
    for (const key of channel.cells.keys()) {
      const [id, field] = key.split('.');
      if (fields.includes(field)) indexes.add(Number(id));
    }
  }
  return [...indexes];
};
