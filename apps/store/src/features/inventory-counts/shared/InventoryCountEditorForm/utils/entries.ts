import type { InventoryCountEntryData } from '@/lib/client/api/inventory-counts';
import type {
  InventoryCountEntryFormValues,
  InventoryCountFormValues,
} from '../types';

export const createEmptyInventoryCountEntry = (
  clientId: string
): InventoryCountEntryFormValues => ({
  clientId,
  stockItem: null,
  actualQuantity: undefined,
  comment: '',
});

export const isBlankInventoryCountEntry = (
  entry: InventoryCountEntryFormValues
) =>
  !entry.stockItem &&
  entry.actualQuantity === undefined &&
  !entry.comment.trim();

export const hasOnlyBlankInventoryCountEntry = (
  entries: readonly InventoryCountEntryFormValues[]
) => entries.length === 1 && isBlankInventoryCountEntry(entries[0]);

export const getInventoryCountFormDefaults = (): InventoryCountFormValues => ({
  warehouse: null,
  inventoryCountNumber: '',
  comment: '',
  inventoryCountEntries: [
    createEmptyInventoryCountEntry('initial-placeholder'),
  ],
});

export const getInventoryCountEntriesPayload = (
  value: InventoryCountFormValues
): InventoryCountEntryData[] =>
  value.inventoryCountEntries
    .filter((entry) => !isBlankInventoryCountEntry(entry))
    .map((entry) => ({
      productVariantId: Number(entry.stockItem?.productVariant.id),
      // Zero means the product was checked and nothing was found, so a product
      // that is not counted yet is sent without a quantity.
      ...(entry.actualQuantity === undefined
        ? {}
        : { actualQuantity: entry.actualQuantity }),
      comment: entry.comment.trim() || null,
    }));

export const getInventoryCountEntriesCount = (
  value: InventoryCountFormValues
) =>
  value.inventoryCountEntries.filter((entry) => entry.stockItem !== null)
    .length;
