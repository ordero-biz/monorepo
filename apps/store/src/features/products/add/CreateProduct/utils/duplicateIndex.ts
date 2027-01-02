import type { CreateProductVariantValues } from '../types';

const uniqueFields = ['sku', 'barcode', 'attributeValueIds'] as const;
type UniqueField = (typeof uniqueFields)[number];

const keyFor = (row: CreateProductVariantValues, field: UniqueField) =>
  field === 'attributeValueIds'
    ? [...new Set(row.attributeValueIds)].sort((a, b) => a - b).join('|')
    : row[field].trim();

// Review order is fixed. Empty identifiers have required errors, never duplicates.
export const createDuplicateIndex = (
  rows: readonly CreateProductVariantValues[]
) => {
  const groups: Record<UniqueField, Map<string, Set<number>>> = {
    sku: new Map(),
    barcode: new Map(),
    attributeValueIds: new Map(),
  };
  const add = (field: UniqueField, key: string, index: number) => {
    if (!key) return;
    const group = groups[field].get(key) ?? new Set<number>();
    group.add(index);
    groups[field].set(key, group);
    return group;
  };
  rows.forEach((row, index) => {
    for (const field of uniqueFields) add(field, keyFor(row, field), index);
  });

  return {
    isDuplicate(field: UniqueField, row: CreateProductVariantValues) {
      return (groups[field].get(keyFor(row, field))?.size ?? 0) > 1;
    },
    move(
      field: UniqueField,
      index: number,
      previous: CreateProductVariantValues,
      next: CreateProductVariantValues
    ) {
      const from = keyFor(previous, field);
      const to = keyFor(next, field);
      const affected = new Set([index]);
      if (from === to) return affected;

      // Only 2 → 1 and 1 → 2 change a peer's duplicate status.
      const oldGroup = groups[field].get(from);
      if (oldGroup) {
        oldGroup.delete(index);
        if (!oldGroup.size) groups[field].delete(from);
        if (oldGroup.size === 1)
          for (const peer of oldGroup) affected.add(peer);
      }
      const newGroup = add(field, to, index);
      if (newGroup?.size === 2) for (const peer of newGroup) affected.add(peer);
      return affected;
    },
  };
};
