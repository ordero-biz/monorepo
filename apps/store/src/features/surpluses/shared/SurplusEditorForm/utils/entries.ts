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
