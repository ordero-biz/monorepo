'use client';

import { useRef, useState } from 'react';
import type { CollectionBlurStore } from '@/lib/components/EditableCollection';
import type {
  PendingSourceWarehouseChange,
  TransferForm,
  TransferWarehouseSelection,
} from '../types';
import { createEmptyTransferEntry } from '../utils/entries';

/**
 * Transfer rows are lines of the source warehouse stock, so switching the
 * source drops them. Ask before discarding picked products.
 */
export const useSourceWarehouseChange = (
  form: TransferForm,
  blurredFields: CollectionBlurStore
) => {
  const nextClientId = useRef(0);
  const [pendingChange, setPendingChange] =
    useState<PendingSourceWarehouseChange | null>(null);

  const applyChange = (
    warehouse: TransferWarehouseSelection | null,
    removeEntries: boolean
  ) => {
    form.setFieldValue('sourceWarehouse', warehouse);
    if (removeEntries) {
      blurredFields.actions.reset();
      form.setFieldValue(
        'transferEntries',
        [createEmptyTransferEntry(`source-change-${nextClientId.current++}`)],
        { dontValidate: true }
      );
      form.setFieldMeta('transferEntries', (prev) => ({
        ...prev,
        errorMap: {},
        errorSourceMap: {},
        isBlurred: false,
      }));
    }
  };

  const requestChange = (warehouse: TransferWarehouseSelection | null) => {
    const currentWarehouse = form.getFieldValue('sourceWarehouse');
    if (currentWarehouse?.id === warehouse?.id) {
      return;
    }

    const hasPickedProducts = form
      .getFieldValue('transferEntries')
      .some((entry) => entry.stockItem !== null);

    if (!hasPickedProducts) {
      applyChange(warehouse, false);
      return;
    }

    setPendingChange({ warehouse });
  };

  const confirmChange = () => {
    if (!pendingChange) {
      return;
    }

    setPendingChange(null);
    applyChange(pendingChange.warehouse, true);
  };

  const cancelChange = () => setPendingChange(null);

  return { pendingChange, requestChange, confirmChange, cancelChange };
};
