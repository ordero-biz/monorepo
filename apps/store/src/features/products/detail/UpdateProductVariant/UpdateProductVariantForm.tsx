import {
  Button,
  Chip,
  FieldHelperText,
  ImagePlaceholder,
  Textarea,
  TextField,
  Typography,
} from '@ordero/ui';
import { useStore } from '@tanstack/react-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { getAttributesDropdown } from '@/lib/client/api/attributes';
import type { AttributeDropdown } from '@/lib/domain/attributes/types';
import { useInitialFocus } from '@/lib/hooks/accessibility/useInitialFocus';
import { attributesQueryKeys } from '@/lib/query/attributes/attributesQueryKeys';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import {
  buildVariantAttributesFromVariant,
  EditProductVariantAttributesDialog,
  mergeVariantAttributesWithDropdown,
} from '../../shared/EditProductVariantAttributesDialog';
import { invalidateProductQueries } from '../../shared/invalidateProductQueries';
import {
  validateProductVariantBarcode,
  validateProductVariantName,
  validateProductVariantSku,
} from '../../shared/validations';
import { useUpdateProductVariantForm } from './hooks/useUpdateProductVariantForm';
import type { UpdateProductVariantFormProps } from './types';

export const UpdateProductVariantForm = ({
  onCancel,
  onUpdated,
  productId,
  variant,
}: UpdateProductVariantFormProps) => {
  const queryClient = useQueryClient();
  const [isAttributesDialogOpen, setIsAttributesDialogOpen] = useState(false);
  const [editedAttributes, setEditedAttributes] = useState<
    AttributeDropdown[] | null
  >(null);

  const attributesDropdownQuery = useQuery({
    enabled: isAttributesDialogOpen,
    queryFn: async () => {
      const result = await getAttributesDropdown();

      if (!result.ok) {
        throw result.error;
      }

      return result.data;
    },
    queryKey: attributesQueryKeys.attributeDropdown(),
  });

  const { form } = useUpdateProductVariantForm({
    onNoChanges: onCancel,
    onUpdated: async () => {
      await invalidateProductQueries(queryClient, productId);
      await onUpdated();
    },
    variant,
  });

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
  const initialFocusRef = useInitialFocus({ preferInvalid: true });

  const resolvedAttributes = useMemo(
    () =>
      editedAttributes
        ? mergeVariantAttributesWithDropdown(
            editedAttributes,
            attributesDropdownQuery.data
          )
        : buildVariantAttributesFromVariant(
            variant,
            attributesDropdownQuery.data
          ),
    [attributesDropdownQuery.data, editedAttributes, variant]
  );

  const selectedAttributeChips = useMemo(() => {
    const selectedIdSet = new Set(attributeValueIds);
    const chips: {
      attributeName: string;
      id: number;
      valueName: string;
    }[] = [];

    for (const attribute of resolvedAttributes) {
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
  }, [attributeValueIds, resolvedAttributes]);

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
          <ImagePlaceholder name={name} size="xl" />
          <div className="grid min-w-0 flex-1 items-start gap-[var(--space-2)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <div className="flex min-w-0 flex-col gap-[var(--space-1-5)]">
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

            <div className="flex min-w-0 flex-col gap-[var(--space-1-5)]">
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
                            onClick={() => setIsAttributesDialogOpen(true)}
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
                              <span className="font-600">{chip.valueName}</span>
                            </Chip>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-[var(--space-1)] rounded-[var(--radius)] border border-dashed border-[var(--color-divider)] px-[var(--space-2)] py-[var(--space-2)] text-center">
                          <Typography color="text-secondary" variant="caption">
                            No attributes assigned yet
                          </Typography>
                          <Button
                            color="primary"
                            onClick={() => setIsAttributesDialogOpen(true)}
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
                        <FieldHelperText invalid>{errorText}</FieldHelperText>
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
                      rows={4}
                      value={field.state.value}
                    />
                  );
                }}
              </form.Field>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-[var(--space-1)]">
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

      <EditProductVariantAttributesDialog
        allowMultipleValuesPerAttribute={false}
        attributes={resolvedAttributes}
        attributeValueIds={attributeValueIds}
        onOpenChange={setIsAttributesDialogOpen}
        onUpdate={({
          attributeValueIds: nextAttributeValueIds,
          attributes: updatedAttributes,
        }) => {
          setEditedAttributes(updatedAttributes);
          form.setFieldValue('attributeValueIds', nextAttributeValueIds);
        }}
        open={isAttributesDialogOpen}
        productVariantName={name || variant.name}
      />
    </div>
  );
};
