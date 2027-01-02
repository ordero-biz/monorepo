import { Button, Dialog, Typography } from '@ordero/ui';
import { useState } from 'react';
import type {
  AttributeDropdown,
  AttributeValue,
} from '@/lib/domain/attributes/types';
import {
  ProductAttributeValuesEditor,
  syncAttributeValues,
} from '../ProductAttributeFields';
import { mergeVariantAttributesWithDropdown } from './resolveVariantAttributes';
import type { EditProductVariantAttributesDialogProps } from './types';

export const EditProductVariantAttributesDialog = ({
  applyDisabled = false,
  attributes,
  attributeValueIds,
  onOpenChange,
  onUpdate,
  open,
  productVariantName,
}: EditProductVariantAttributesDialogProps) => {
  const [selectedAttributeValueIds, setSelectedAttributeValueIds] =
    useState<number[]>(attributeValueIds);
  const [selectedAttributes, setSelectedAttributes] =
    useState<AttributeDropdown[]>(attributes);
  const [sessionKey, setSessionKey] = useState(0);
  const [prevOpen, setPrevOpen] = useState(open);
  const [prevAttributes, setPrevAttributes] = useState(attributes);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setSelectedAttributeValueIds(attributeValueIds);
      setSelectedAttributes(attributes);
      setPrevAttributes(attributes);
      setSessionKey((current) => current + 1);
    }
  } else if (open && attributes !== prevAttributes) {
    setPrevAttributes(attributes);
    setSelectedAttributes((current) =>
      mergeVariantAttributesWithDropdown(current, attributes)
    );
  }

  const replaceAttributeValueIds = (
    attribute: AttributeDropdown,
    values: AttributeValue[]
  ) => {
    const attributeValueIdSet = new Set(
      attribute.attributeValues.map((value) => value.id)
    );
    setSelectedAttributeValueIds((currentIds) => [
      ...currentIds.filter((id) => !attributeValueIdSet.has(id)),
      ...values.map((value) => value.id),
    ]);
  };

  return (
    <Dialog.Root onOpenChange={onOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Viewport>
          <Dialog.Popup size="md">
            <Dialog.Header>
              <Dialog.Title>Edit attributes</Dialog.Title>
              <Typography variant="body2">{productVariantName}</Typography>
              <Dialog.Description>
                Changes apply only to this variant.
              </Dialog.Description>
            </Dialog.Header>

            <Dialog.Content scrollable>
              <ProductAttributeValuesEditor
                key={sessionKey}
                attributes={selectedAttributes}
                fieldsetAriaLabel="Variant attribute values"
                getSelectedValues={(attribute) =>
                  attribute.attributeValues.filter((value) =>
                    selectedAttributeValueIds.includes(value.id)
                  )
                }
                initialIsAddingAttribute={attributes.length === 0}
                multiple={false}
                onAddAttribute={(attribute) => {
                  setSelectedAttributes((current) =>
                    current.some((item) => item.id === attribute.id)
                      ? current
                      : [...current, attribute]
                  );
                }}
                onRemoveAttribute={(attribute) => {
                  setSelectedAttributes((current) =>
                    current.filter((item) => item.id !== attribute.id)
                  );
                  replaceAttributeValueIds(attribute, []);
                }}
                onValuesChange={({ attribute, values }) => {
                  setSelectedAttributes((current) =>
                    syncAttributeValues({
                      attributes: current,
                      attributeId: attribute.id,
                      values,
                    })
                  );
                  replaceAttributeValueIds(attribute, values);
                }}
              />
            </Dialog.Content>

            <Dialog.Footer closeButtonLabel="Cancel">
              <Button
                disabled={applyDisabled}
                color="primary"
                onClick={() => {
                  onUpdate({
                    attributeValueIds: selectedAttributeValueIds,
                    attributes: selectedAttributes,
                  });
                  onOpenChange(false);
                }}
                type="button"
              >
                Apply changes
              </Button>
            </Dialog.Footer>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
