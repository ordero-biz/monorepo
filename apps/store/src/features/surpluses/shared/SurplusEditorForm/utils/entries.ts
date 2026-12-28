import type { SurplusEntryData } from '@/lib/client/api/surpluses';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import type { SurplusEntryFormValues, SurplusFormValues } from '../types';

export const createEmptySurplusEntry = (
  clientId: string
): SurplusEntryFormValues => ({
  clientId,
  productVariant: null,
  unitOfMeasurement: null,
  quantity: undefined,
  unitCost: undefined,
  comment: '',
});

export const isBlankSurplusEntry = (entry: SurplusEntryFormValues) =>
  !entry.productVariant &&
  !entry.unitOfMeasurement &&
  entry.quantity === undefined &&
  entry.unitCost === undefined &&
  !entry.comment.trim();

export const hasOnlyBlankSurplusEntry = (entries: SurplusEntryFormValues[]) =>
  entries.length === 1 && isBlankSurplusEntry(entries[0]);

const hasPositiveId = (value: string | number | null) =>
  value !== null && Number.isInteger(Number(value)) && Number(value) > 0;

const isPositiveNumber = (value: number | undefined) =>
  value !== undefined && Number.isFinite(value) && value > 0;

const isNonnegativeNumber = (value: number | undefined) =>
  value !== undefined && Number.isFinite(value) && value >= 0;

const isCompleteSurplusEntry = (entry: SurplusEntryFormValues) =>
  hasPositiveId(entry.productVariant?.id ?? null) &&
  hasPositiveId(entry.unitOfMeasurement?.id ?? null) &&
  isPositiveNumber(entry.quantity) &&
  isNonnegativeNumber(entry.unitCost);

export const getSurplusFormDefaults = (
  initialSurplus?: SurplusDetails
): SurplusFormValues => ({
  warehouse: initialSurplus
    ? {
        id: initialSurplus.warehouse.id,
        name: initialSurplus.warehouse.name,
        status: initialSurplus.warehouse.status,
      }
    : null,
  surplusNumber: initialSurplus?.surplusNumber ?? '',
  comment: initialSurplus?.comment ?? '',
  surplusEntries: initialSurplus?.surplusEntries.length
    ? initialSurplus.surplusEntries.map((entry) => ({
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
        unitCost: entry.unitCost,
        comment: entry.comment ?? '',
      }))
    : [createEmptySurplusEntry('initial-placeholder')],
});

export const getSurplusEntriesPayload = (
  value: SurplusFormValues
): SurplusEntryData[] =>
  value.surplusEntries
    .filter((entry) => !isBlankSurplusEntry(entry))
    .map((entry) => ({
      productVariantId: Number(entry.productVariant?.id),
      unitOfMeasurementId: Number(entry.unitOfMeasurement?.id),
      quantity: Number(entry.quantity),
      unitCost: Number(entry.unitCost),
      comment: entry.comment.trim() || null,
    }));

export const getSurplusEntryAmount = (
  entry: Pick<SurplusEntryFormValues, 'quantity' | 'unitCost'> | undefined
) => {
  const amount = Number(entry?.quantity) * Number(entry?.unitCost);
  return Number.isFinite(amount) ? amount : 0;
};

export const getSurplusTotal = (
  value: Pick<SurplusFormValues, 'surplusEntries'>
): { count: number; total: number } => {
  const completeEntries = value.surplusEntries.filter(isCompleteSurplusEntry);

  return {
    count: completeEntries.length,
    total: completeEntries.reduce(
      (total, entry) => total + getSurplusEntryAmount(entry),
      0
    ),
  };
};
