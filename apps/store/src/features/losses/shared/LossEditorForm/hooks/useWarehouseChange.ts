'use client';

import { useRef, useState } from 'react';
import type { CollectionBlurStore } from '@/lib/components/EditableCollection';
import type {
  LossForm,
  LossWarehouseSelection,
  PendingWarehouseChange,
} from '../types';
import { createEmptyLossEntry } from '../utils/entries';

/**
 * Loss rows are lines of the warehouse stock, so switching the warehouse
 * drops them. Ask before discarding picked products.
 */
export const useWarehouseChange = (
  form: LossForm,
  blurredFields: CollectionBlurStore
) => {
  const nextClientId = useRef(0);
  const [pendingChange, setPendingChange] =
    useState<PendingWarehouseChange | null>(null);

  const applyChange = (
    warehouse: LossWarehouseSelection | null,
    removeEntries: boolean
  ) => {
    form.setFieldValue('warehouse', warehouse);
    if (removeEntries) {
      blurredFields.actions.reset();
      form.setFieldValue(
        'lossEntries',
        [createEmptyLossEntry(`warehouse-change-${nextClientId.current++}`)],
        { dontValidate: true }
      );
      form.setFieldMeta('lossEntries', (prev) => ({
        ...prev,
        errorMap: {},
        errorSourceMap: {},
        isBlurred: false,
      }));
    }
  };

  const requestChange = (warehouse: LossWarehouseSelection | null) => {
    const currentWarehouse = form.getFieldValue('warehouse');
    if (currentWarehouse?.id === warehouse?.id) {
      return;
    }

    const hasPickedProducts = form
      .getFieldValue('lossEntries')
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
