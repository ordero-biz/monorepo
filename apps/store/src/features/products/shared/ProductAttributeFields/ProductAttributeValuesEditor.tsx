import { Button, FieldHelperText, IconButton } from '@ordero/ui';
import { X } from 'lucide-react';
import { useId, useState } from 'react';
import type {
  AttributeDropdown,
  AttributeValue,
} from '@/lib/domain/attributes/types';
import { ProductAttributesCombobox } from '../ProductAttributesCombobox';
import { ProductAttributeValuesCombobox } from '../ProductAttributeValuesCombobox';
import { AttributeValuesRow } from './AttributeValuesRow';
import type { ProductAttributeValuesEditorProps } from './types';

const syncAttributeValues = ({
  attributes,
  attributeId,
  values,
}: {
  attributes: AttributeDropdown[];
  attributeId: number;
  values: AttributeValue[];
}) => {
  const valuesById = new Map(values.map((value) => [value.id, value]));

  return attributes.map((item) =>
    item.id === attributeId
      ? {
          ...item,
          attributeValues: item.attributeValues.map(
            (value) => valuesById.get(value.id) ?? value
          ),
        }
      : item
  );
};

export const ProductAttributeValuesEditor = ({
  addAttributeButtonRef,
  attributes,
  attributesError,
  fieldsetAriaLabel,
  getSelectedValues,
  getValuesAriaLabel,
  initialIsAddingAttribute = false,
  multiple,
  onAddAttribute,
  onAttributesBlur,
  onRemoveAttribute,
  onValuesBlur,
  onValuesChange,
  valuesError,
}: ProductAttributeValuesEditorProps) => {
  const fieldId = useId();
  const [isAddingAttribute, setIsAddingAttribute] = useState(
    initialIsAddingAttribute
  );
  const [focusAttributeId, setFocusAttributeId] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const handleValuesChange = (
    attribute: AttributeDropdown,
    values: AttributeValue[]
  ) => {
    const nextAttributes = syncAttributeValues({
      attributes,
      attributeId: attribute.id,
      values,
    });
    onValuesChange({ attribute, values, nextAttributes });
  };

  return (
    <fieldset
      aria-label={fieldsetAriaLabel}
      className="m-0 flex min-w-0 flex-col gap-[var(--space-2)] border-0 p-0"
    >
      <output aria-live="polite" className="sr-only">
        {announcement}
      </output>
      {attributes.map((attribute) => {
        const selectedValues = getSelectedValues(attribute);
        const inputId = `${fieldId}-${attribute.id}-values`;
        const hintId = `${fieldId}-${attribute.id}-hint`;
        const valuesAriaLabel = getValuesAriaLabel?.(attribute);

        return (
          <AttributeValuesRow
            key={attribute.id}
            attributeName={attribute.name}
            inputId={inputId}
            hintId={hintId}
            empty={selectedValues.length === 0}
            multiple={multiple}
            onRemove={() => {
              const remainingAttributes = attributes.filter(
                (item) => item.id !== attribute.id
              );
              onRemoveAttribute(attribute, remainingAttributes);
              setAnnouncement(`${attribute.name} removed.`);
            }}
          >
            <div className="min-w-0">
              {multiple ? (
                <ProductAttributeValuesCombobox
                  attribute={attribute}
                  id={inputId}
                  aria-label={valuesAriaLabel}
                  aria-describedby={
                    selectedValues.length === 0 ? hintId : undefined
                  }
                  autoFocus={focusAttributeId === attribute.id}
                  emptyText="No values found"
                  invalid={Boolean(valuesError)}
                  multiple
                  name={`attributeValues[${attribute.id}]`}
                  onBlur={onValuesBlur}
                  onValueChange={(values) =>
                    handleValuesChange(attribute, values)
                  }
                  options={attribute.attributeValues}
                  placeholder="Select values"
                  size="s"
                  value={selectedValues}
                />
              ) : (
                <ProductAttributeValuesCombobox
                  attribute={attribute}
                  id={inputId}
                  aria-label={valuesAriaLabel}
                  aria-describedby={
                    selectedValues.length === 0 ? hintId : undefined
                  }
                  autoFocus={focusAttributeId === attribute.id}
                  emptyText="No values found"
                  endAdornment={
                    selectedValues.length > 0 ? (
                      <IconButton
                        aria-label={`Clear ${attribute.name}`}
                        onClick={() => handleValuesChange(attribute, [])}
                        size="xs"
                        type="button"
                      >
                        <X aria-hidden="true" />
                      </IconButton>
                    ) : undefined
                  }
                  invalid={Boolean(valuesError)}
                  name={`attributeValues[${attribute.id}]`}
                  onBlur={onValuesBlur}
                  onValueChange={(value) =>
                    handleValuesChange(attribute, value ? [value] : [])
                  }
                  options={attribute.attributeValues}
                  placeholder="Select a value"
                  size="s"
                  value={selectedValues[0] ?? null}
                />
              )}
            </div>
          </AttributeValuesRow>
        );
      })}

      {isAddingAttribute ? (
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-[var(--space-1)]">
          <label
            className="col-span-2 text-[length:var(--input-label-size-desktop)] leading-[var(--input-label-line-height-desktop)] font-[var(--input-label-weight)] text-muted-foreground"
            htmlFor={`${fieldId}-new-attribute`}
          >
            Attribute
          </label>
          <div className="min-w-0">
            <ProductAttributesCombobox
              aria-describedby={`${fieldId}-new-attribute-hint`}
              aria-label="Attribute"
              autoFocus
              defaultOpen
              disabledAttributeIds={attributes.map((attribute) => attribute.id)}
              id={`${fieldId}-new-attribute`}
              invalid={Boolean(attributesError)}
              name="attributes"
              onBlur={onAttributesBlur}
              onValueChange={(attribute) => {
                if (!attribute) return;
                if (attributes.some((item) => item.id === attribute.id)) return;
                const nextAttributes = [...attributes, attribute];
                onAddAttribute(attribute, nextAttributes);
                setIsAddingAttribute(false);
                setFocusAttributeId(attribute.id);
                setAnnouncement(`${attribute.name} added. Select its values.`);
              }}
              size="s"
              value={null}
            />
          </div>
          <Button
            aria-label="Cancel adding attribute"
            color="inherit"
            onClick={() => setIsAddingAttribute(false)}
            size="s"
            type="button"
            variant="text"
          >
            Cancel
          </Button>
          <div className="col-span-2">
            <FieldHelperText as="p" id={`${fieldId}-new-attribute-hint`}>
              Choose an attribute, then select its values
            </FieldHelperText>
          </div>
        </div>
      ) : (
        <div className="flex flex-col">
          <Button
            aria-label="Add attribute"
            onClick={() => setIsAddingAttribute(true)}
            ref={addAttributeButtonRef}
            type="button"
            variant="text"
          >
            + Add attribute
          </Button>
        </div>
      )}
      {attributesError && (
        <FieldHelperText invalid>{attributesError}</FieldHelperText>
      )}
      {valuesError && <FieldHelperText invalid>{valuesError}</FieldHelperText>}
    </fieldset>
  );
};
