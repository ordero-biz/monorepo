import type { LossEntryData } from '@/lib/client/api/losses';
import type { LossDetails } from '@/lib/domain/losses/types';
import type {
  LossEntryFormValues,
  LossFormValues,
  LossStockItemSelection,
} from '../types';

export const createEmptyLossEntry = (
  clientId: string
): LossEntryFormValues => ({
  clientId,
  stockItem: null,
  quantity: undefined,
  comment: '',
});

export const isBlankLossEntry = (entry: LossEntryFormValues) =>
  !entry.stockItem && entry.quantity === undefined && !entry.comment.trim();

export const hasOnlyBlankLossEntry = (
  entries: readonly LossEntryFormValues[]
) => entries.length === 1 && isBlankLossEntry(entries[0]);

const isCompleteLossEntry = (entry: LossEntryFormValues) =>
  entry.stockItem !== null &&
  entry.quantity !== undefined &&
  Number.isFinite(entry.quantity) &&
  entry.quantity > 0;

/** Saved rows have no known `available` until the stock line is re-picked. */
export const getLossFormDefaults = (
  initialLoss?: LossDetails
): LossFormValues => ({
  warehouse: initialLoss
    ? {
        id: initialLoss.warehouse.id,
        name: initialLoss.warehouse.name,
        status: initialLoss.warehouse.status,
      }
    : null,
  lossNumber: initialLoss?.lossNumber ?? '',
  comment: initialLoss?.comment ?? '',
  lossEntries: initialLoss?.lossEntries.length
    ? initialLoss.lossEntries.map((entry) => ({
        clientId: `existing-${entry.id}`,
        stockItem: {
          productVariant: {
            id: entry.productVariant.id,
            name: entry.productVariant.name,
            sku: entry.productVariant.sku,
            barcode: entry.productVariant.barcode,
          },
          unitOfMeasurement: {
            id: entry.unitOfMeasurement.id,
            name: entry.unitOfMeasurement.name,
            symbol: entry.unitOfMeasurement.symbol,
          },
        },
        quantity: entry.quantity,
        comment: entry.comment ?? '',
      }))
    : [createEmptyLossEntry('initial-placeholder')],
});

export const getLossEntriesPayload = (value: LossFormValues): LossEntryData[] =>
  value.lossEntries
    .filter((entry) => !isBlankLossEntry(entry))
    .map((entry) => ({
      productVariantId: Number(entry.stockItem?.productVariant.id),
      unitOfMeasurementId: Number(entry.stockItem?.unitOfMeasurement.id),
      quantity: Number(entry.quantity),
      comment: entry.comment.trim() || null,
    }));

export const getLossEntriesCount = (value: LossFormValues) =>
  value.lossEntries.filter(isCompleteLossEntry).length;

export const getStockItemKey = (stockItem: LossStockItemSelection) =>
  `${stockItem.productVariant.id}:${stockItem.unitOfMeasurement.id}`;

export const getUnitOfMeasurementLabel = (
  unit: LossStockItemSelection['unitOfMeasurement']
) => (unit.symbol ? `${unit.name} (${unit.symbol})` : unit.name);
