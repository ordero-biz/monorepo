import { Card, Textarea, TextField } from '@ordero/ui';
import { useSelector } from '@tanstack/react-store';
// Direct path: the warehouses barrel pulls in WarehouseDetail, which imports supplies.
import {
  type WarehouseComboboxValue,
  WarehousesAsyncCombobox,
} from '@/features/warehouses/shared/WarehousesAsyncCombobox';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import type { InventoryCountInformationProps } from './types';
import {
  validateInventoryCountNumber,
  validateInventoryCountWarehouse,
} from './validations';

// Stock can be counted only in an active warehouse.
const isWarehouseDisabled = ({ status }: WarehouseComboboxValue) =>
  status === WAREHOUSE_STATUS.DRAFT;

export const InventoryCountInformation = ({
  disabled,
  form,
  onWarehouseChange,
  warehouseRef,
}: InventoryCountInformationProps) => {
  const submissionAttempts = useSelector(
    form.store,
    (state) => state.submissionAttempts
  );

  return (
    <Card.Root variant="filled">
      <Card.Header>
        <Card.Title>Inventory count information</Card.Title>
      </Card.Header>
      <Card.Content>
        <div
          data-entry-information=""
          className="grid gap-[var(--space-2)] sm:grid-cols-2"
        >
          <form.Field
            name="warehouse"
            validators={{
              onChange: validateInventoryCountWarehouse,
            }}
          >
            {(field) => {
              const errorText = getFieldSubmitChangeErrorText(
                field.state.meta,
                submissionAttempts
              );

              return (
                <WarehousesAsyncCombobox
                  disabled={disabled}
                  errorText={errorText}
                  invalid={Boolean(errorText)}
                  isOptionDisabled={isWarehouseDisabled}
                  label="Warehouse"
                  name={field.name}
                  onBlur={field.handleBlur}
                  onValueChange={onWarehouseChange}
                  ref={warehouseRef}
                  required
                  size="s"
                  value={field.state.value}
                />
              );
            }}
          </form.Field>
          <form.Field
            name="inventoryCountNumber"
            validators={{
              onChange: validateInventoryCountNumber,
            }}
          >
            {(field) => {
              const errorText = getFieldSubmitChangeErrorText(
                field.state.meta,
                submissionAttempts
              );

              return (
                <TextField
                  disabled={disabled}
                  errorText={errorText}
                  invalid={Boolean(errorText)}
                  label="Count number"
                  name={field.name}
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  required
                  size="s"
                  value={field.state.value}
                />
              );
            }}
          </form.Field>
          <div className="sm:col-span-2">
            <form.Field name="comment">
              {(field) => (
                <Textarea
                  disabled={disabled}
                  label="Comment"
                  name={field.name}
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  resize="none"
                  rows={2}
                  value={field.state.value}
                />
              )}
            </form.Field>
          </div>
        </div>
      </Card.Content>
    </Card.Root>
  );
};
