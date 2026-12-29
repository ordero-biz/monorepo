import type { SupplyEntryData } from '@/lib/client/api/supplies';
import type { SupplyDetails } from '@/lib/domain/supplies/types';
import type { SupplyEntryFormValues, SupplyFormValues } from '../types';

export const createEmptySupplyEntry = (
  clientId: string
): SupplyEntryFormValues => ({
  clientId,
  productVariant: null,
  unitOfMeasurement: null,
  quantity: undefined,
  unitPrice: undefined,
  comment: '',
});

export const isBlankSupplyEntry = (entry: SupplyEntryFormValues) =>
  !entry.productVariant &&
  !entry.unitOfMeasurement &&
  entry.quantity === undefined &&
  entry.unitPrice === undefined &&
  !entry.comment.trim();

export const hasOnlyBlankSupplyEntry = (entries: SupplyEntryFormValues[]) =>
  entries.length === 1 && isBlankSupplyEntry(entries[0]);

const hasPositiveId = (value: string | number | null) =>
  value !== null && Number.isInteger(Number(value)) && Number(value) > 0;

const isPositiveNumber = (value: number | undefined) =>
  value !== undefined && Number.isFinite(value) && value > 0;

const isNonnegativeNumber = (value: number | undefined) =>
  value !== undefined && Number.isFinite(value) && value >= 0;

const isCompleteSupplyEntry = (entry: SupplyEntryFormValues) =>
  hasPositiveId(entry.productVariant?.id ?? null) &&
  hasPositiveId(entry.unitOfMeasurement?.id ?? null) &&
  isPositiveNumber(entry.quantity) &&
  isNonnegativeNumber(entry.unitPrice);

export const getSupplyFormDefaults = (
  initialSupply?: SupplyDetails
): SupplyFormValues => ({
  supplier: initialSupply
    ? {
        id: initialSupply.supplier.id,
        name: initialSupply.supplier.name,
        status: initialSupply.supplier.status,
      }
    : null,
  warehouse: initialSupply
    ? {
        id: initialSupply.warehouse.id,
        name: initialSupply.warehouse.name,
        status: initialSupply.warehouse.status,
      }
    : null,
  supplyNumber: initialSupply?.supplyNumber ?? '',
  supplierInvoiceNumber: initialSupply?.supplierInvoiceNumber ?? '',
  comment: initialSupply?.comment ?? '',
  supplyEntries: initialSupply?.supplyEntries.length
    ? initialSupply.supplyEntries.map((entry) => ({
        clientId: `existing-${entry.id}`,
        productVariant: {
          id: entry.productVariant.id,
          name: entry.productVariant.name,
          sku: entry.productVariant.sku ?? '',
        },
        unitOfMeasurement: {
          id: entry.unitOfMeasurement.id,
          name: entry.unitOfMeasurement.name,
          symbol: entry.unitOfMeasurement.symbol,
          status: entry.unitOfMeasurement.status,
        },
        quantity: entry.quantity,
        unitPrice: entry.unitPrice,
        comment: entry.comment ?? '',
      }))
    : [createEmptySupplyEntry('initial-placeholder')],
});

export const getSupplyEntriesPayload = (
  value: SupplyFormValues
): SupplyEntryData[] =>
  value.supplyEntries
    .filter((entry) => !isBlankSupplyEntry(entry))
    .map((entry) => ({
      productVariantId: Number(entry.productVariant?.id),
      unitOfMeasurementId: Number(entry.unitOfMeasurement?.id),
      quantity: Number(entry.quantity),
      unitPrice: Number(entry.unitPrice),
      comment: entry.comment.trim() || null,
    }));

export const getSupplyEntryAmount = (
  entry: Pick<SupplyEntryFormValues, 'quantity' | 'unitPrice'> | undefined
) => {
  const amount = Number(entry?.quantity) * Number(entry?.unitPrice);
  return Number.isFinite(amount) ? amount : 0;
};

export const getSupplyTotal = (
  value: Pick<SupplyFormValues, 'supplyEntries'>
): { count: number; total: number } => {
  const completeEntries = value.supplyEntries.filter(isCompleteSupplyEntry);

  return {
    count: completeEntries.length,
    total: completeEntries.reduce(
      (total, entry) => total + getSupplyEntryAmount(entry),
      0
    ),
  };
};
