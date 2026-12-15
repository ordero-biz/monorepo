import {
  Alert,
  Button,
  Chip,
  Dialog,
  FieldHelperText,
  Textarea,
  TextField,
  Typography,
} from '@ordero/ui';
import { useStore } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import type { AttributeDropdown } from '@/lib/domain/attributes/types';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import { EditProductVariantAttributesDialog } from '../../shared/EditProductVariantAttributesDialog';
import { invalidateProductQueries } from '../../shared/invalidateProductQueries';
import {
  validateProductVariantBarcode,
  validateProductVariantName,
  validateProductVariantSku,
} from '../../shared/validations';
import { useCreateProductVariantForm } from './hooks/useCreateProductVariantForm';
import type { CreateProductVariantDialogProps } from './types';

export const CreateProductVariantDialog = ({
  onCreated,
  onOpenChange,
  open,
  productId,
}: CreateProductVariantDialogProps) => {
  const formId = useId();
  const queryClient = useQueryClient();
  const [isAttributesDialogOpen, setIsAttributesDialogOpen] = useState(false);
  const [selectedAttributes, setSelectedAttributes] = useState<
    AttributeDropdown[]
  >([]);

  const { form } = useCreateProductVariantForm({
    onCreated: async (variantId) => {
      onOpenChange(false);
      await invalidateProductQueries(queryClient, productId);
      if (variantId !== undefined) {
        await onCreated?.(variantId);
      }
    },
    productId,
  });

  useEffect(() => {
    if (!open) {
      form.reset();
      setSelectedAttributes([]);
      setIsAttributesDialogOpen(false);
    }
  }, [form, open]);

  const submissionAttempts = useStore(
    form.store,
    (state) => state.submissionAttempts
  );
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting);
  const name = useStore(form.store, (state) => state.values.name);
  const attributeValueIds = useStore(
    form.store,
    (state) => state.values.attributeValueIds
  );

  const selectedAttributeChips = useMemo(() => {
    const selectedIdSet = new Set(attributeValueIds);
    const chips: {
      attributeName: string;
      id: number;
      valueName: string;
    }[] = [];

    for (const attribute of selectedAttributes) {
      for (const value of attribute.attributeValues) {
        if (selectedIdSet.has(value.id)) {
          chips.push({
            attributeName: attribute.name,
            id: value.id,
            valueName: value.name,
          });
        }
      }
    }

    return chips;
  }, [attributeValueIds, selectedAttributes]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isSubmitting) {
      return;
    }

    onOpenChange(nextOpen);
  };

  return (
    <>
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

                    <form.Field name="attributeValueIds">
                      {(field) => {
                        const errorText = getFieldSubmitChangeErrorText(
                          field.state.meta,
                          submissionAttempts
                        );

                        return (
                          <div className="flex flex-col gap-[var(--space-1)]">
                            <div className="flex items-center justify-between gap-[var(--space-1)]">
                              <span className="text-[length:var(--input-label-size-desktop)] leading-[var(--input-label-line-height-desktop)] font-[var(--input-label-weight)] text-muted-foreground">
                                Attributes
                              </span>
                              {selectedAttributeChips.length > 0 ? (
                                <Button
                                  color="primary"
                                  onClick={() =>
                                    setIsAttributesDialogOpen(true)
                                  }
                                  size="s"
                                  type="button"
                                  variant="text"
                                >
                                  Edit attributes
                                </Button>
                              ) : null}
                            </div>
                            {selectedAttributeChips.length > 0 ? (
                              <div className="flex flex-wrap gap-[var(--space-1)]">
                                {selectedAttributeChips.map((chip) => (
                                  <Chip key={chip.id} size="s" variant="soft">
                                    <span className="font-normal">
                                      {chip.attributeName}:
                                    </span>{' '}
                                    <span className="font-600">
                                      {chip.valueName}
                                    </span>
                                  </Chip>
                                ))}
                              </div>
                            ) : (
                              <div className="flex flex-col items-center justify-center gap-[var(--space-1)] rounded-[var(--radius)] border border-dashed border-[var(--color-divider)] px-[var(--space-2)] py-[var(--space-2)] text-center">
                                <Typography
                                  color="text-secondary"
                                  variant="caption"
                                >
                                  No attributes assigned yet
                                </Typography>
                                <Button
                                  color="primary"
                                  onClick={() =>
                                    setIsAttributesDialogOpen(true)
                                  }
                                  size="s"
                                  startIcon={<Plus aria-hidden="true" />}
                                  type="button"
                                  variant="text"
                                >
                                  Add attributes
                                </Button>
                              </div>
                            )}
                            {errorText ? (
                              <FieldHelperText invalid>
                                {errorText}
                              </FieldHelperText>
                            ) : null}
                          </div>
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

      <EditProductVariantAttributesDialog
        allowMultipleValuesPerAttribute={false}
        attributes={selectedAttributes}
        attributeValueIds={attributeValueIds}
        onOpenChange={setIsAttributesDialogOpen}
        onUpdate={({
          attributeValueIds: nextAttributeValueIds,
          attributes: updatedAttributes,
        }) => {
          setSelectedAttributes(updatedAttributes);
          form.setFieldValue('attributeValueIds', nextAttributeValueIds);
        }}
        open={isAttributesDialogOpen}
        productVariantName={name.trim() || 'New variant'}
      />
    </>
  );
};
