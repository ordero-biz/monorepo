import type { ReactNode, Ref } from 'react';
import type {
  AttributeDropdown,
  AttributeValue,
} from '@/lib/domain/attributes/types';

export type AttributeValuesRowProps = {
  attributeName: string;
  inputId: string;
  hintId: string;
  empty: boolean;
  errorText?: string;
  multiple: boolean;
  onRemove: () => void;
  children: ReactNode;
};

export type ProductAttributeValuesChange = {
  attribute: AttributeDropdown;
  values: AttributeValue[];
  nextAttributes: AttributeDropdown[];
};

export type ProductAttributeValuesEditorProps = {
  addAttributeButtonRef?: Ref<HTMLButtonElement>;
  attributes: AttributeDropdown[];
  attributesError?: string;
  fieldsetAriaLabel: string;
  getSelectedValues: (attribute: AttributeDropdown) => AttributeValue[];
  getValuesAriaLabel?: (attribute: AttributeDropdown) => string;
  getValuesError?: (attribute: AttributeDropdown) => string | undefined;
  initialIsAddingAttribute?: boolean;
  multiple: boolean;
  onAddAttribute: (
    attribute: AttributeDropdown,
    nextAttributes: AttributeDropdown[]
  ) => void;
  onAttributesBlur?: () => void;
  onRemoveAttribute: (
    attribute: AttributeDropdown,
    remainingAttributes: AttributeDropdown[]
  ) => void;
  onValuesBlur?: () => void;
  onValuesChange: (change: ProductAttributeValuesChange) => void;
  valuesError?: string;
};
