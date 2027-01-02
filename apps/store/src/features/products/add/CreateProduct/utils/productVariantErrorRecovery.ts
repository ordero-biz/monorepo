import {
  type ErrorChannels,
  entryMessage,
  isEntryErrors,
} from '@/lib/components/EditableCollection';

import type { CreateProductVariantValues, VariantRow } from '../types';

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
  rows: readonly VariantRow[],
  clientId: string,
  errors: ErrorChannels
) => {
  const index = rows.findIndex((row) => row.clientId === clientId);
  if (index < 0) return;
  const field = controlOrder.find((key) =>
    entryMessage(errors, `${clientId}.${key}`)
  );
  return field ? variantControlId(index, field) : undefined;
};

export const getInvalidProductVariantIds = (
  errors: ErrorChannels,
  fields: readonly string[]
) => {
  const ids = new Set<string>();
  for (const channel of [errors.onChange, errors.onSubmit]) {
    if (!isEntryErrors(channel)) continue;
    for (const key of channel.cells.keys()) {
      const separator = key.lastIndexOf('.');
      if (fields.includes(key.slice(separator + 1)))
        ids.add(key.slice(0, separator));
    }
  }
  return [...ids];
};
