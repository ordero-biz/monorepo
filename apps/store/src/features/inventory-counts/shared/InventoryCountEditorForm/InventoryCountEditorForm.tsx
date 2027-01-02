'use client';

import { useSelector } from '@tanstack/react-store';
import { InventoryCountEntries } from './InventoryCountEntries';
import { InventoryCountInformation } from './InventoryCountInformation';
import type { InventoryCountEditorFormProps } from './types';

export const InventoryCountEditorForm = ({
  form,
  blurredFields,
  submit,
  onWarehouseChange,
  warehouseRef,
  children,
}: InventoryCountEditorFormProps) => {
  const isSubmitting = useSelector(form.store, (state) => state.isSubmitting);

  return (
    <form
      aria-busy={isSubmitting}
      aria-label="Inventory count"
      className="flex flex-col gap-[var(--space-3)]"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        return submit();
      }}
    >
      <InventoryCountInformation
        disabled={isSubmitting}
        form={form}
        onWarehouseChange={onWarehouseChange}
        warehouseRef={warehouseRef}
      />

      <InventoryCountEntries
        blurredFields={blurredFields}
        disabled={isSubmitting}
        form={form}
      />

      {children}
    </form>
  );
};
