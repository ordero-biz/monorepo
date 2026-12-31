import { Alert, Button, Dialog, TextField } from '@ordero/ui';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import { validateWarehouseName } from '../../shared/validations';
import type { UpdateWarehouseFormDialogContentProps } from './types';

export const UpdateWarehouseFormDialogContent = ({
  form,
  isWarehouseActive,
}: UpdateWarehouseFormDialogContentProps) => (
  <form.Subscribe selector={(state) => state.submissionAttempts}>
    {(submissionAttempts) => (
      <>
        <Dialog.Content>
          <div className="flex flex-col gap-[var(--space-2)]">
            {isWarehouseActive ? (
              <Alert severity="neutral">
                <strong>Active warehouse.</strong> The name can no longer be
                changed, but you can still update the address and comment.
              </Alert>
            ) : (
              <form.Field
                name="name"
                validators={{
                  onChange: validateWarehouseName,
                  onSubmit: validateWarehouseName,
                }}
              >
                {(field) => {
                  const errorText = getFieldSubmitChangeErrorText(
                    field.state.meta,
                    submissionAttempts
                  );

                  return (
                    <TextField
                      errorText={errorText}
                      invalid={Boolean(errorText)}
                      label="Name"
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
            )}

            <form.Field name="address">
              {(field) => {
                const errorText = getFieldSubmitChangeErrorText(
                  field.state.meta,
                  submissionAttempts
                );

                return (
                  <TextField
                    errorText={errorText}
                    invalid={Boolean(errorText)}
                    label="Address"
                    name={field.name}
                    onBlur={field.handleBlur}
                    onValueChange={field.handleChange}
                    size="s"
                    value={field.state.value ?? ''}
                  />
                );
              }}
            </form.Field>

            <form.Field name="comment">
              {(field) => {
                const errorText = getFieldSubmitChangeErrorText(
                  field.state.meta,
                  submissionAttempts
                );

                return (
                  <TextField
                    errorText={errorText}
                    invalid={Boolean(errorText)}
                    label="Comment"
                    name={field.name}
                    onBlur={field.handleBlur}
                    onValueChange={field.handleChange}
                    size="s"
                    value={field.state.value}
                  />
                );
              }}
            </form.Field>
          </div>
        </Dialog.Content>

        <Dialog.Footer>
          <form.Subscribe
            selector={(state) =>
              [state.values.name, state.isSubmitting] as const
            }
          >
            {([name, isSubmitting]) => (
              <Button disabled={isSubmitting || !name.trim()} type="submit">
                {isSubmitting ? 'Saving...' : 'Save'}
              </Button>
            )}
          </form.Subscribe>
        </Dialog.Footer>
      </>
    )}
  </form.Subscribe>
);
