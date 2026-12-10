'use client';

import { useRef, useState } from 'react';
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
export const useWarehouseChange = (form: LossForm) => {
  const nextClientId = useRef(0);
  const [pendingChange, setPendingChange] =
    useState<PendingWarehouseChange | null>(null);

  const clearEntries = async () => {
    const count = form.getFieldValue('lossEntries').length;
    // Removing rows (instead of replacing the array) also drops their errors.
    for (let index = count - 1; index >= 0; index -= 1) {
      await form.removeFieldValue('lossEntries', index);
    }
    form.pushFieldValue(
      'lossEntries',
      createEmptyLossEntry(`warehouse-change-${nextClientId.current++}`)
    );
  };

  const applyChange = async (
    warehouse: LossWarehouseSelection | null,
    removeEntries: boolean
  ) => {
    form.setFieldValue('warehouse', warehouse);
    if (removeEntries) {
      await clearEntries();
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
      void applyChange(warehouse, false);
      return;
    }

    setPendingChange({ warehouse });
  };

  const confirmChange = async () => {
    if (!pendingChange) {
      return;
    }

    setPendingChange(null);
    await applyChange(pendingChange.warehouse, true);
  };

  const cancelChange = () => setPendingChange(null);

  return { pendingChange, requestChange, confirmChange, cancelChange };
};
