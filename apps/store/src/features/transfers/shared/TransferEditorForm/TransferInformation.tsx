import { Card, Textarea, TextField, Typography } from '@ordero/ui';
import { useStore } from '@tanstack/react-form';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import { TransferWarehouseCombobox } from './selectors';
import type { TransferInformationProps } from './types';
import {
  validateTransferDestinationWarehouse,
  validateTransferNumber,
  validateTransferSourceWarehouse,
} from './validations';

export const TransferInformation = ({
  created,
  disabled,
  form,
  onSourceWarehouseChange,
  sourceWarehouseRef,
  updated,
}: TransferInformationProps) => {
  const submissionAttempts = useStore(
    form.store,
    (state) => state.submissionAttempts
  );

  const sourceWarehouse = useStore(
    form.store,
    (state) => state.values.sourceWarehouse
  );

  const auditDetails = [
    ...(created ? [{ label: 'Created', value: created }] : []),
    ...(updated ? [{ label: 'Updated', value: updated }] : []),
  ];

  return (
    <Card.Root variant="filled">
      <Card.Header>
        <Card.Title>Transfer information</Card.Title>
      </Card.Header>
      <Card.Content>
        <div className="grid gap-[var(--space-2)] md:grid-cols-3">
          <form.Field
            name="transferNumber"
            validators={{
              onChange: validateTransferNumber,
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
                  label="Name"
                  name={field.name}
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  placeholder="e.g. Weekend restock"
                  required
                  size="s"
                  value={field.state.value}
                />
              );
            }}
          </form.Field>
          <form.Field
            name="sourceWarehouse"
            validators={{
              onChange: validateTransferSourceWarehouse,
            }}
          >
            {(field) => {
              const errorText = getFieldSubmitChangeErrorText(
                field.state.meta,
                submissionAttempts
              );

              return (
                <TransferWarehouseCombobox
                  disabled={disabled}
                  errorText={errorText}
                  invalid={Boolean(errorText)}
                  label="From warehouse"
                  name={field.name}
                  onBlur={field.handleBlur}
                  onValueChange={onSourceWarehouseChange}
                  placeholder="Select warehouse"
                  ref={sourceWarehouseRef}
                  required
                  size="s"
                  value={field.state.value}
                />
              );
            }}
          </form.Field>
          <form.Field
            name="destinationWarehouse"
            validators={{
              onChangeListenTo: ['sourceWarehouse'],
              onChange: ({ value, fieldApi }) =>
                validateTransferDestinationWarehouse({
                  value,
                  sourceWarehouse:
                    fieldApi.form.getFieldValue('sourceWarehouse'),
                }),
            }}
          >
            {(field) => {
              const errorText = getFieldSubmitChangeErrorText(
                field.state.meta,
                submissionAttempts
              );

              return (
                <TransferWarehouseCombobox
                  disabled={disabled}
                  errorText={errorText}
                  invalid={Boolean(errorText)}
                  isOptionDisabled={(warehouse) =>
                    warehouse.id === sourceWarehouse?.id
                  }
                  label="To warehouse"
                  name={field.name}
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  placeholder="Select warehouse"
                  required
                  size="s"
                  value={field.state.value}
                />
              );
            }}
          </form.Field>
          <div className="md:col-span-3">
            <form.Field name="comment">
              {(field) => (
                <Textarea
                  disabled={disabled}
                  label="Comment"
                  name={field.name}
                  onBlur={field.handleBlur}
                  onValueChange={field.handleChange}
                  placeholder="Add a note for the receiving warehouse"
                  resize="none"
                  rows={2}
                  value={field.state.value}
                />
              )}
            </form.Field>
          </div>
        </div>
      </Card.Content>
      {auditDetails.length > 0 && (
        <>
          <Card.Divider />
          <Card.Content>
            <dl className="grid gap-[var(--space-2)] md:grid-cols-3">
              {auditDetails.map(({ label, value }) => (
                <div
                  className="flex min-w-0 flex-col gap-[var(--space-0-5)]"
                  key={label}
                >
                  <dt>
                    <Typography color="text-secondary" variant="body2">
                      {label}
                    </Typography>
                  </dt>
                  <dd className="min-w-0 whitespace-pre-wrap break-words">
                    <Typography variant="body2">{value}</Typography>
                  </dd>
                </div>
              ))}
            </dl>
          </Card.Content>
        </>
      )}
    </Card.Root>
  );
};
