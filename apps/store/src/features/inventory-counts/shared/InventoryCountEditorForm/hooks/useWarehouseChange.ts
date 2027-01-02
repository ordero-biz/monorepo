'use client';

import { useRef, useState } from 'react';
import type { CollectionBlurStore } from '@/lib/components/EditableCollection';
import type {
  InventoryCountForm,
  InventoryCountWarehouseSelection,
  PendingWarehouseChange,
} from '../types';
import { createEmptyInventoryCountEntry } from '../utils/entries';

/**
 * Inventory count rows are lines of the warehouse stock, so switching the
 * warehouse drops them. Ask before discarding picked products.
 */
export const useWarehouseChange = (
  form: InventoryCountForm,
  blurredFields: CollectionBlurStore
) => {
  const nextClientId = useRef(0);
  const [pendingChange, setPendingChange] =
    useState<PendingWarehouseChange | null>(null);

  const applyChange = (
    warehouse: InventoryCountWarehouseSelection | null,
    removeEntries: boolean
  ) => {
    form.setFieldValue('warehouse', warehouse);
    if (removeEntries) {
      blurredFields.actions.reset();
      form.setFieldValue(
        'inventoryCountEntries',
        [
          createEmptyInventoryCountEntry(
            `warehouse-change-${nextClientId.current++}`
          ),
        ],
        { dontValidate: true }
      );
      form.setFieldMeta('inventoryCountEntries', (prev) => ({
        ...prev,
        errorMap: {},
        errorSourceMap: {},
        isBlurred: false,
      }));
    }
  };

  const requestChange = (
    warehouse: InventoryCountWarehouseSelection | null
  ) => {
    const currentWarehouse = form.getFieldValue('warehouse');
    if (currentWarehouse?.id === warehouse?.id) {
      return;
    }

    const hasPickedProducts = form
      .getFieldValue('inventoryCountEntries')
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
