import { Card, Textarea, TextField } from '@ordero/ui';
import { useSelector } from '@tanstack/react-store';
// Direct path: the warehouses barrel pulls in WarehouseDetail, which imports supplies.
import { WarehousesAsyncCombobox } from '@/features/warehouses/shared/WarehousesAsyncCombobox';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import type { LossInformationProps } from './types';
import { validateLossNumber, validateLossWarehouse } from './validations';

export const LossInformation = ({
  disabled,
  form,
  onWarehouseChange,
  warehouseRef,
}: LossInformationProps) => {
  const submissionAttempts = useSelector(
    form.store,
    (state) => state.submissionAttempts
  );

  return (
    <Card.Root variant="filled">
      <Card.Header>
        <Card.Title>Loss information</Card.Title>
      </Card.Header>
      <Card.Content>
        <div
          data-entry-information=""
          className="grid gap-[var(--space-2)] sm:grid-cols-2"
        >
          <form.Field
            name="warehouse"
            validators={{
              onChange: validateLossWarehouse,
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
            name="lossNumber"
            validators={{
              onChange: validateLossNumber,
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
                  label="Loss number"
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
              {(field) => {
                const errorText = getFieldSubmitChangeErrorText(
                  field.state.meta,
                  submissionAttempts
                );

                return (
                  <Textarea
                    disabled={disabled}
                    errorText={errorText}
                    invalid={Boolean(errorText)}
                    label="Comment"
                    name={field.name}
                    onBlur={field.handleBlur}
                    onValueChange={field.handleChange}
                    resize="none"
                    rows={2}
                    value={field.state.value}
                  />
                );
              }}
            </form.Field>
          </div>
        </div>
      </Card.Content>
    </Card.Root>
  );
};
