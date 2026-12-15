import type { TransferEntryData } from '@/lib/client/api/transfers';
import type {
  TransferDetails,
  TransferEntry,
} from '@/lib/domain/transfers/types';
import type {
  TransferEntryFormValues,
  TransferFormValues,
  TransferStockItemSelection,
} from '../types';

// FIFO cost is not linear across lots, so this average only previews unsaved quantity changes.
const getSavedUnitPrice = ({ quantity, totalPrice }: TransferEntry) =>
  typeof totalPrice === 'number' && quantity > 0
    ? totalPrice / quantity
    : undefined;

export const getTransferFormDefaults = (
  initialTransfer?: TransferDetails
): TransferFormValues => ({
  transferNumber: initialTransfer?.transferNumber ?? '',
  sourceWarehouse: initialTransfer
    ? {
        id: initialTransfer.sourceWarehouse.id,
        name: initialTransfer.sourceWarehouse.name,
        status: initialTransfer.sourceWarehouse.status,
      }
    : null,
  destinationWarehouse: initialTransfer
    ? {
        id: initialTransfer.destinationWarehouse.id,
        name: initialTransfer.destinationWarehouse.name,
        status: initialTransfer.destinationWarehouse.status,
      }
    : null,
  comment: initialTransfer?.comment ?? '',
  transferEntries: initialTransfer?.transferEntries.length
    ? initialTransfer.transferEntries.map((entry) => ({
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
          available: entry.availableQuantity ?? undefined,
          unitPrice: getSavedUnitPrice(entry),
        },
        quantity: entry.quantity,
        comment: entry.comment ?? '',
      }))
    : [createEmptyTransferEntry('initial-placeholder')],
});

export const createEmptyTransferEntry = (
  clientId: string
): TransferEntryFormValues => ({
  clientId,
  stockItem: null,
  quantity: undefined,
  comment: '',
});

export const isBlankTransferEntry = (entry: TransferEntryFormValues) =>
  !entry.stockItem && entry.quantity === undefined && !entry.comment.trim();

export const hasOnlyBlankTransferEntry = (
  entries: readonly TransferEntryFormValues[]
) => entries.length === 1 && isBlankTransferEntry(entries[0]);

export const getTransferEntriesPayload = (
  value: TransferFormValues
): TransferEntryData[] =>
  value.transferEntries
    .filter((entry) => !isBlankTransferEntry(entry))
    .map((entry) => {
      const comment = entry.comment.trim();

      return {
        productVariantId: Number(entry.stockItem?.productVariant.id),
        unitOfMeasurementId: Number(entry.stockItem?.unitOfMeasurement.id),
        quantity: Number(entry.quantity),
        ...(comment ? { comment } : {}),
      };
    });

export const getStockItemKey = (stockItem: TransferStockItemSelection) =>
  `${stockItem.productVariant.id}:${stockItem.unitOfMeasurement.id}`;

export const getUnitOfMeasurementLabel = (
  unit: TransferStockItemSelection['unitOfMeasurement']
) => (unit.symbol ? `${unit.name} (${unit.symbol})` : unit.name);

export const getTransferEntryTotal = ({
  quantity,
  stockItem,
}: TransferEntryFormValues) =>
  quantity === undefined || stockItem?.unitPrice === undefined
    ? undefined
    : quantity * stockItem.unitPrice;
