import { Card, Textarea, TextField } from '@ordero/ui';
import { useStore } from '@tanstack/react-form';
// Direct path: the warehouses barrel pulls in WarehouseDetail, which imports supplies.
import { WarehousesAsyncCombobox } from '@/features/warehouses/shared/WarehousesAsyncCombobox';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import type { SurplusInformationProps } from './types';
import { validateSurplusNumber, validateSurplusWarehouse } from './validations';

export const SurplusInformation = ({
  disabled,
  form,
}: SurplusInformationProps) => {
  const submissionAttempts = useStore(
    form.store,
    (state) => state.submissionAttempts
  );

  return (
    <Card.Root variant="filled">
      <Card.Header>
        <Card.Title>Surplus information</Card.Title>
      </Card.Header>
      <Card.Content>
        <div className="grid gap-[var(--space-2)] md:grid-cols-3">
          <form.Field
            name="warehouse"
            validators={{
              onChange: validateSurplusWarehouse,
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
                  onValueChange={field.handleChange}
                  required
                  size="s"
                  value={field.state.value}
                />
              );
            }}
          </form.Field>
          <form.Field
            name="surplusNumber"
            validators={{
              onChange: validateSurplusNumber,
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
                  label="Surplus number"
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
          <TextField
            disabled
            helperText="Surpluses from transfers are created on receiving"
            label="Source"
            size="s"
            value="Manual"
          />
          <div className="md:col-span-3">
            <form.Field name="comment">
              {(field) => (
                <Textarea
                  disabled={disabled}
                  label="Comment"
                  name={field.name}
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  placeholder="Where and why the extra stock was found"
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
