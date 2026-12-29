import { useStore } from '@tanstack/react-form';
import type { AttributeValue } from '@/lib/domain/attributes/types';
import { useScrollAfterAppend } from '@/lib/hooks/useScrollAfterAppend';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import { ProductAttributeValuesEditor } from '../../shared/ProductAttributeFields';
import { PRODUCT_GENERATION_MODE } from './constants';
import type { ProductAttributeValuesFieldProps } from './types';
import { getAttributeValueSelections } from './utils/productGeneration';
import { validateSingleVariantAttributeValues } from './utils/validations';

const getValueId = (value: AttributeValue) => String(value.id);

export const ProductAttributeValuesField = ({
  productVariantsGenerationForm,
}: ProductAttributeValuesFieldProps) => {
  const submissionAttempts = useStore(
    productVariantsGenerationForm.store,
    (state) => state.submissionAttempts
  );

  const generationMode = useStore(
    productVariantsGenerationForm.store,
    (state) => state.values.generationMode
  );

  const attributeCount = useStore(
    productVariantsGenerationForm.store,
    (state) => state.values.attributes.length
  );

  const {
    targetRef: addAttributeButtonRef,
    scheduleScroll: scheduleScrollAfterAttributeAdd,
  } = useScrollAfterAppend<HTMLButtonElement>(attributeCount);

  return (
    <productVariantsGenerationForm.Field name="attributes">
      {(attributesField) => {
        const attributesError = getFieldSubmitChangeErrorText(
          attributesField.state.meta,
          submissionAttempts
        );
        const attributes = attributesField.state.value;

        return (
          <productVariantsGenerationForm.Field name="attributeValues">
            {(valuesField) => {
              // Single mode reports extra values beside the affected attribute.
              const valuesError =
                generationMode === PRODUCT_GENERATION_MODE.many
                  ? getFieldSubmitChangeErrorText(
                      valuesField.state.meta,
                      submissionAttempts
                    )
                  : undefined;

              return (
                <ProductAttributeValuesEditor
                  addAttributeButtonRef={addAttributeButtonRef}
                  attributes={attributes}
                  attributesError={attributesError}
                  fieldsetAriaLabel="Product attributes"
                  getSelectedValues={(attribute) => {
                    const selectedIds =
                      valuesField.state.value[String(attribute.id)] ?? [];

                    return attribute.attributeValues.filter((value) =>
                      selectedIds.includes(String(value.id))
                    );
                  }}
                  getValuesAriaLabel={(attribute) => `${attribute.name} values`}
                  getValuesError={(attribute) =>
                    validateSingleVariantAttributeValues({
                      generationMode,
                      value: {
                        attributes: [attribute],
                        attributeValues: valuesField.state.value,
                      },
                    })
                  }
                  multiple={generationMode === PRODUCT_GENERATION_MODE.many}
                  onAddAttribute={(_attribute, nextAttributes) => {
                    scheduleScrollAfterAttributeAdd(nextAttributes.length);
                    attributesField.handleChange(nextAttributes);
                    valuesField.handleChange(
                      getAttributeValueSelections(
                        valuesField.state.value,
                        nextAttributes
                      )
                    );
                  }}
                  onAttributesBlur={attributesField.handleBlur}
                  onRemoveAttribute={(_attribute, remainingAttributes) => {
                    attributesField.handleChange(remainingAttributes);
                    valuesField.handleChange(
                      getAttributeValueSelections(
                        valuesField.state.value,
                        remainingAttributes
                      )
                    );
                  }}
                  onValuesBlur={valuesField.handleBlur}
                  onValuesChange={({ attribute, values, nextAttributes }) => {
                    attributesField.handleChange(nextAttributes);
                    valuesField.handleChange({
                      ...valuesField.state.value,
                      [String(attribute.id)]: values.map(getValueId),
                    });
                  }}
                  valuesError={valuesError}
                />
              );
            }}
          </productVariantsGenerationForm.Field>
        );
      }}
    </productVariantsGenerationForm.Field>
  );
};
