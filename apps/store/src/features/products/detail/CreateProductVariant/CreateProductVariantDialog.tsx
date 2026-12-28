import { Alert, Button, Dialog, Textarea, TextField } from '@ordero/ui';
import { useStore } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useId, useState } from 'react';
import type { AttributeDropdown } from '@/lib/domain/attributes/types';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import { invalidateProductQueries } from '../../shared/invalidateProductQueries';
import { ProductUnitOfMeasurementCombobox } from '../../shared/ProductUnitOfMeasurementCombobox';
import { ProductVariantAttributesField } from '../../shared/ProductVariantAttributesField';
import {
  validateProductUnitOfMeasurement,
  validateProductVariantBarcode,
  validateProductVariantName,
  validateProductVariantSku,
} from '../../shared/validations';
import { getCreateProductVariantDefaultValues } from './constants';
import { useCreateProductVariantForm } from './hooks/useCreateProductVariantForm';
import type { CreateProductVariantDialogProps } from './types';

export const CreateProductVariantDialog = ({
  defaultUnitOfMeasurement = null,
  onCreated,
  onOpenChange,
  open,
  productId,
}: CreateProductVariantDialogProps) => {
  const formId = useId();
  const queryClient = useQueryClient();
  const [selectedAttributes, setSelectedAttributes] = useState<
    AttributeDropdown[]
  >([]);

  const { form } = useCreateProductVariantForm({
    defaultUnitOfMeasurement,
    onCreated: async (variantId) => {
      await invalidateProductQueries(queryClient, productId);
      if (variantId !== undefined) {
        await onCreated?.(variantId);
      }
      onOpenChange(false);
    },
    productId,
  });

  useEffect(() => {
    if (!open) {
      form.reset(
        getCreateProductVariantDefaultValues(defaultUnitOfMeasurement)
      );
      setSelectedAttributes([]);
    }
  }, [defaultUnitOfMeasurement, form, open]);

  const submissionAttempts = useStore(
    form.store,
    (state) => state.submissionAttempts
  );
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  const name = useStore(form.store, (state) => state.values.name);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isSubmitting) {
      return;
    }

    onOpenChange(nextOpen);
  };

  return (
    <Dialog.Root onOpenChange={handleOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Viewport>
          <Dialog.Popup size="sm">
            <Dialog.Header>
              <Dialog.Title>Add variant</Dialog.Title>
            </Dialog.Header>

            <Dialog.Content scrollable>
              <div className="flex flex-col gap-[var(--space-2)]">
                <Alert severity="neutral" variant="soft">
                  New variants start in Draft status so you can review them
                  before activating.
                </Alert>

                <form
                  className="flex flex-col gap-[var(--space-2)]"
                  id={formId}
                  noValidate
                  onSubmit={(event) => {
                    event.preventDefault();
                    form.handleSubmit();
                  }}
                >
                  <form.Field
                    name="name"
                    validators={{
                      onBlur: validateProductVariantName,
                      onChange: validateProductVariantName,
                      onSubmit: validateProductVariantName,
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
                          label="Variant name"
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

                  <div className="grid grid-cols-1 gap-[var(--space-2)] sm:grid-cols-2">
                    <form.Field
                      name="sku"
                      validators={{
                        onBlur: validateProductVariantSku,
                        onChange: validateProductVariantSku,
                        onSubmit: validateProductVariantSku,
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
                            label="SKU"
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
                      name="barcode"
                      validators={{
                        onBlur: validateProductVariantBarcode,
                        onChange: validateProductVariantBarcode,
                        onSubmit: validateProductVariantBarcode,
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
                            label="Barcode"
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
                  </div>

                  <form.Field
                    name="unitOfMeasurement"
                    validators={{
                      onBlur: validateProductUnitOfMeasurement,
                      onChange: validateProductUnitOfMeasurement,
                      onSubmit: validateProductUnitOfMeasurement,
                    }}
                  >
                    {(field) => {
                      const errorText = getFieldSubmitChangeErrorText(
                        field.state.meta,
                        submissionAttempts
                      );

                      return (
                        <ProductUnitOfMeasurementCombobox
                          errorText={errorText}
                          invalid={Boolean(errorText)}
                          label="Unit of measurement"
                          name={field.name}
                          onBlur={field.handleBlur}
                          onValueChange={field.handleChange}
                          placeholder="Select unit"
                          required
                          size="s"
                          value={field.state.value}
                        />
                      );
                    }}
                  </form.Field>

                  <form.Field name="attributeValueIds">
                    {(field) => {
                      const errorText = getFieldSubmitChangeErrorText(
                        field.state.meta,
                        submissionAttempts
                      );

                      return (
                        <ProductVariantAttributesField
                          attributes={selectedAttributes}
                          attributeValueIds={field.state.value}
                          errorText={errorText}
                          onUpdate={({
                            attributeValueIds: nextAttributeValueIds,
                            attributes: updatedAttributes,
                          }) => {
                            setSelectedAttributes(updatedAttributes);
                            field.handleChange(nextAttributeValueIds);
                          }}
                          productVariantName={name.trim() || 'New variant'}
                        />
                      );
                    }}
                  </form.Field>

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
                          resize="none"
                          rows={3}
                          value={field.state.value}
                        />
                      );
                    }}
                  </form.Field>
                </form>
              </div>
            </Dialog.Content>

            <Dialog.Footer
              closeButtonLabel="Cancel"
              closeDisabled={isSubmitting}
            >
              <Button
                color="primary"
                disabled={isSubmitting}
                form={formId}
                type="submit"
              >
                {isSubmitting ? 'Creating...' : 'Create variant'}
              </Button>
            </Dialog.Footer>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
