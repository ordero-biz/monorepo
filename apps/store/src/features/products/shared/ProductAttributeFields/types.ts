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
  multiple: boolean;
  onRemove: () => void;
  children: ReactNode;
};

export type ProductAttributeValuesEditorProps = {
  addAttributeButtonRef?: Ref<HTMLButtonElement>;
  attributes: AttributeDropdown[];
  attributesError?: string;
  fieldsetAriaLabel: string;
  getSelectedValues: (attribute: AttributeDropdown) => AttributeValue[];
  getValuesAriaLabel?: (attribute: AttributeDropdown) => string;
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
  onValuesChange: (
    attribute: AttributeDropdown,
    values: AttributeValue[],
    nextAttributes: AttributeDropdown[]
  ) => void;
  valuesError?: string;
};
