import { Button, ImagePlaceholder, Textarea, TextField } from '@ordero/ui';
import { useStore } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { Package } from 'lucide-react';
import { useInitialFocus } from '@/lib/hooks/accessibility/useInitialFocus';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import { invalidateProductQueries } from '../../shared/invalidateProductQueries';
import { ProductCategoryCombobox } from '../../shared/ProductCategoryCombobox';
import {
  validateProductCategory,
  validateProductName,
} from '../../shared/validations';
import { useUpdateProductForm } from './hooks/useUpdateProductForm';
import type { UpdateProductFormProps } from './types';

export const UpdateProductForm = ({
  onCancel,
  onUpdated,
  product,
}: UpdateProductFormProps) => {
  const queryClient = useQueryClient();
  const { form } = useUpdateProductForm({
    onNoChanges: onCancel,
    onUpdated: async () => {
      await invalidateProductQueries(queryClient, product.id);
      await onUpdated();
    },
    product,
  });

  const submissionAttempts = useStore(
    form.store,
    (state) => state.submissionAttempts
  );
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  const name = useStore(form.store, (state) => state.values.name);
  const initialFocusRef = useInitialFocus({ preferInvalid: true });

  return (
    <div ref={initialFocusRef}>
      <form
        className="flex flex-col gap-[var(--space-2)]"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          form.handleSubmit();
        }}
      >
        <div className="flex flex-wrap items-start gap-[var(--space-2)]">
          <ImagePlaceholder
            aria-label={name.trim() ? undefined : 'Product image unavailable'}
            icon={<Package aria-hidden="true" />}
            name={name}
            size="xl"
          />
          <div className="grid min-w-0 flex-1 items-start gap-[var(--space-3)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
            <div className="flex min-w-0 flex-col gap-[var(--space-2)]">
              <form.Field
                name="name"
                validators={{
                  onBlur: validateProductName,
                  onChange: validateProductName,
                  onSubmit: validateProductName,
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
                      label="Product name"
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
                name="category"
                validators={{
                  onBlur: validateProductCategory,
                  onChange: validateProductCategory,
                  onSubmit: validateProductCategory,
                }}
              >
                {(field) => {
                  const errorText = getFieldSubmitChangeErrorText(
                    field.state.meta,
                    submissionAttempts
                  );

                  return (
                    <ProductCategoryCombobox
                      errorText={errorText}
                      invalid={Boolean(errorText)}
                      label="Category"
                      name={field.name}
                      onBlur={field.handleBlur}
                      onValueChange={field.handleChange}
                      placeholder="Select category"
                      required
                      size="s"
                      value={field.state.value}
                    />
                  );
                }}
              </form.Field>
            </div>

            <div className="flex min-w-0 flex-col gap-[var(--space-2)]">
              <form.Field name="description">
                {(field) => {
                  const errorText = getFieldSubmitChangeErrorText(
                    field.state.meta,
                    submissionAttempts
                  );

                  return (
                    <Textarea
                      errorText={errorText}
                      invalid={Boolean(errorText)}
                      label="Description"
                      name={field.name}
                      onBlur={field.handleBlur}
                      onValueChange={field.handleChange}
                      placeholder="Description"
                      resize="none"
                      rows={4}
                      value={field.state.value}
                    />
                  );
                }}
              </form.Field>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-[var(--space-1)]">
          <Button
            disabled={isSubmitting}
            onClick={onCancel}
            size="s"
            type="button"
            variant="outlined"
          >
            Cancel
          </Button>
          <Button
            color="primary"
            disabled={isSubmitting}
            size="s"
            type="submit"
          >
            {isSubmitting ? 'Saving...' : 'Save changes'}
          </Button>
        </div>
      </form>
    </div>
  );
};
