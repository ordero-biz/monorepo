import { Chip, FieldHelperText, FieldLabel, IconButton } from '@ordero/ui';
import { useSelector } from '@tanstack/react-store';
import { Pencil, Plus } from 'lucide-react';
import { useId } from 'react';
import { entryMessage } from '@/lib/components/EditableCollection';
import { REQUIRED_VARIANT_ATTRIBUTE_MESSAGE } from './constants';
import type { ProductVariantAttributesProps } from './types';
import { getProductVariantAttributeValues } from './utils/productGeneration';
import { variantControlId } from './utils/productVariantErrors';
import { editVariant, selectVariantErrors } from './utils/variantCollection';

export const ProductVariantAttributes = ({
  attributes,
  productVariantsCreationForm,
  onEditAttributes,
  requireAttributeValueIds,
  variantIndex,
  productVariantName,
}: ProductVariantAttributesProps) => {
  const errorId = useId();
  const pending = useSelector(
    productVariantsCreationForm.store,
    (state) => state.isSubmitting
  );
  const clientId = String(variantIndex);
  const attributeValueIds =
    useSelector(
      productVariantsCreationForm.store,
      (state) => state.values.productVariants[variantIndex]?.attributeValueIds
    ) ?? [];
  const validationErrorText = useSelector(
    productVariantsCreationForm.store,
    (state) =>
      entryMessage(selectVariantErrors(state), `${clientId}.attributeValueIds`)
  );
  const errorText =
    validationErrorText ??
    (requireAttributeValueIds && attributeValueIds.length === 0
      ? REQUIRED_VARIANT_ATTRIBUTE_MESSAGE
      : undefined);
  const selectedAttributeValues = getProductVariantAttributeValues(
    attributes,
    attributeValueIds
  );

  const hasValues = selectedAttributeValues.length > 0;
  const actionLabel = `${hasValues ? 'Edit' : 'Add'} attributes for ${productVariantName}`;
  return (
    <div className="flex flex-col gap-[var(--space-0-5)]">
      <FieldLabel
        as="span"
        invalid={Boolean(errorText)}
        required={requireAttributeValueIds}
      >
        Attributes
      </FieldLabel>
      <fieldset
        aria-label={`Attributes for ${productVariantName}`}
        className="flex min-w-0 flex-wrap items-center gap-[var(--space-1)]"
        aria-invalid={Boolean(errorText)}
        aria-describedby={errorText ? errorId : undefined}
      >
        {selectedAttributeValues.map((attributeValue) => (
          <Chip
            disabled={pending}
            aria-label={attributeValue.name}
            key={attributeValue.id}
            onDelete={() => {
              editVariant(productVariantsCreationForm, {
                clientId,
                index: variantIndex,
                field: 'attributeValueIds',
                value: attributeValueIds.filter(
                  (id) => id !== attributeValue.id
                ),
              });
            }}
            size="s"
            variant="soft"
          >
            {attributeValue.name}
          </Chip>
        ))}
        <IconButton
          id={variantControlId(variantIndex, 'attributeValueIds')}
          disabled={pending}
          aria-describedby={errorText ? errorId : undefined}
          aria-label={actionLabel}
          onClick={() => {
            if (!productVariantsCreationForm.state.isSubmitting)
              onEditAttributes(variantIndex);
          }}
          size="xs"
          title={actionLabel}
          type="button"
        >
          {hasValues ? (
            <Pencil aria-hidden="true" />
          ) : (
            <Plus aria-hidden="true" />
          )}
        </IconButton>
      </fieldset>
      {errorText ? (
        <FieldHelperText id={errorId} invalid>
          {errorText}
        </FieldHelperText>
      ) : null}
    </div>
  );
};
