import { useSelector } from '@tanstack/react-store';
import {
  EditProductVariantAttributesDialog,
  type ProductVariantAttributesUpdate,
} from '../../shared/EditProductVariantAttributesDialog';
import type { EditGeneratedProductVariantAttributesProps } from './types';
import { applyVariantAttributes } from './utils/variantCollection';

export const EditGeneratedProductVariantAttributes = ({
  onAttributesUpdated,
  attributes,
  productVariantsCreationForm,
  onOpenChange,
  variantIndex,
}: EditGeneratedProductVariantAttributesProps) => {
  // Read parent values without registering another instance of its fields.
  const productVariant = useSelector(
    productVariantsCreationForm.store,
    (state) => state.values.productVariants[variantIndex]
  );
  const pending = useSelector(
    productVariantsCreationForm.store,
    (state) => state.isSubmitting
  );
  const applyAttributes = ({
    attributeValueIds: nextAttributeValueIds,
    attributes: updatedAttributes,
  }: ProductVariantAttributesUpdate) => {
    // A stale Apply callback must not replace the options without the selected IDs.
    if (
      productVariantsCreationForm.state.isSubmitting ||
      !productVariantsCreationForm.state.values.productVariants[variantIndex]
    )
      return;
    onAttributesUpdated(variantIndex, updatedAttributes);
    applyVariantAttributes(
      productVariantsCreationForm,
      variantIndex,
      nextAttributeValueIds
    );
  };

  return (
    <EditProductVariantAttributesDialog
      applyDisabled={pending}
      attributes={attributes}
      attributeValueIds={productVariant?.attributeValueIds ?? []}
      onOpenChange={onOpenChange}
      onUpdate={applyAttributes}
      open
      productVariantName={productVariant?.name ?? ''}
    />
  );
};
