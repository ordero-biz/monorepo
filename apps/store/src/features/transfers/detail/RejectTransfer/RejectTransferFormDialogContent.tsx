import { Button, Dialog, Select, Textarea } from '@ordero/ui';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import { REJECTION_REASON_OPTIONS } from './constants';
import type { RejectTransferFormDialogContentProps } from './types';

export const RejectTransferFormDialogContent = ({
  form,
}: RejectTransferFormDialogContentProps) => (
  <form.Subscribe
    selector={(state) =>
      [state.submissionAttempts, state.isSubmitting] as const
    }
  >
    {([submissionAttempts, isSubmitting]) => (
      <>
        <Dialog.Content>
          <div className="flex flex-col gap-[var(--space-2)]">
            <form.Field name="rejectionReason">
              {(field) => {
                const errorText = getFieldSubmitChangeErrorText(
                  field.state.meta,
                  submissionAttempts
                );

                return (
                  <Select
                    disabled={isSubmitting}
                    errorText={errorText}
                    invalid={Boolean(errorText)}
                    label="Reason"
                    name={field.name}
                    onBlur={field.handleBlur}
                    onValueChange={(value) => field.handleChange(value || null)}
                    options={REJECTION_REASON_OPTIONS}
                    placeholder="Select a reason"
                    size="s"
                    value={field.state.value}
                    width="full"
                  />
                );
              }}
            </form.Field>
            <form.Field name="rejectionComment">
              {(field) => {
                const errorText = getFieldSubmitChangeErrorText(
                  field.state.meta,
                  submissionAttempts
                );

                return (
                  <Textarea
                    disabled={isSubmitting}
                    errorText={errorText}
                    invalid={Boolean(errorText)}
                    label="Comment"
                    name={field.name}
                    onBlur={field.handleBlur}
                    onValueChange={field.handleChange}
                    placeholder="Add details for the sender, e.g. which boxes were damaged"
                    resize="none"
                    rows={3}
                    value={field.state.value}
                  />
                );
              }}
            </form.Field>
          </div>
        </Dialog.Content>

        <Dialog.Footer closeButtonLabel="Cancel" closeDisabled={isSubmitting}>
          <Button color="error" disabled={isSubmitting} type="submit">
            {isSubmitting ? 'Rejecting...' : 'Reject transfer'}
          </Button>
        </Dialog.Footer>
      </>
    )}
  </form.Subscribe>
);
