import { Button, Chip, FieldHelperText, Typography } from '@ordero/ui';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EditProductVariantAttributesDialog } from '../EditProductVariantAttributesDialog';
import type { ProductVariantAttributesFieldProps } from './types';

export const ProductVariantAttributesField = ({
  allowMultipleValuesPerAttribute = false,
  attributes,
  attributeValueIds,
  errorText,
  onDialogOpenChange,
  onUpdate,
  productVariantName,
}: ProductVariantAttributesFieldProps) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleDialogOpenChange = (nextOpen: boolean) => {
    setIsDialogOpen(nextOpen);
    onDialogOpenChange?.(nextOpen);
  };

  const selectedAttributeChips = useMemo(() => {
    const selectedIdSet = new Set(attributeValueIds);
    const chips: {
      attributeName: string;
      id: number;
      valueName: string;
    }[] = [];

    for (const attribute of attributes) {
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
  }, [attributes, attributeValueIds]);

  return (
    <>
      <div className="flex flex-col gap-[var(--space-1)]">
        <div className="flex items-center justify-between gap-[var(--space-1)]">
          <span className="text-[length:var(--input-label-size-desktop)] leading-[var(--input-label-line-height-desktop)] font-[var(--input-label-weight)] text-muted-foreground">
            Attributes
          </span>
          {selectedAttributeChips.length > 0 && (
            <Button
              color="primary"
              onClick={() => handleDialogOpenChange(true)}
              size="s"
              type="button"
              variant="text"
            >
              Edit attributes
            </Button>
          )}
        </div>
        {selectedAttributeChips.length > 0 ? (
          <div className="flex flex-wrap gap-[var(--space-1)]">
            {selectedAttributeChips.map((chip) => (
              <Chip key={chip.id} size="s" variant="soft">
                <span className="font-normal">{chip.attributeName}:</span>{' '}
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
              onClick={() => handleDialogOpenChange(true)}
              size="s"
              startIcon={<Plus aria-hidden="true" />}
              type="button"
              variant="text"
            >
              Add attributes
            </Button>
          </div>
        )}
        {errorText && <FieldHelperText invalid>{errorText}</FieldHelperText>}
      </div>

      <EditProductVariantAttributesDialog
        allowMultipleValuesPerAttribute={allowMultipleValuesPerAttribute}
        attributes={attributes}
        attributeValueIds={attributeValueIds}
        onOpenChange={handleDialogOpenChange}
        onUpdate={onUpdate}
        open={isDialogOpen}
        productVariantName={productVariantName}
      />
    </>
  );
};
