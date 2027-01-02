import { useToastManager } from '@ordero/ui';
import { revalidateLogic, useForm } from '@tanstack/react-form';
import { getFieldErrorMessages } from '@/lib/utils/form/error/getFieldErrorMessages';
import { createProductVariantsCreationDefaultValues } from '../constants';
import type {
  ProductCommonValues,
  ProductVariantsCreationValues,
} from '../types';
import {
  mapVariantErrors,
  resolveCreateProductFormErrors,
} from '../utils/entryCollection';
import { submitCreateProduct } from '../utils/submitAction';
import type { validateProductConfiguration } from '../utils/validations';

type UseCreateProductFormArgs = {
  onFieldErrors?: (errors: Record<string, string>) => void;
  onCreated: () => Promise<void> | void;
  validateConfiguration: (
    value: ProductVariantsCreationValues
  ) => ReturnType<typeof validateProductConfiguration>;
};

export const useCreateProductForm = ({
  onCreated,
  onFieldErrors,
  validateConfiguration,
}: UseCreateProductFormArgs) => {
  const { add: addToast } = useToastManager();
  const form = useForm({
    defaultValues: createProductVariantsCreationDefaultValues,
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: ({ value }) => {
        const errors = validateConfiguration(value);
        return errors
          ? { fields: mapVariantErrors(value.productVariants, errors.fields) }
          : undefined;
      },
    },
    onSubmitInvalid: ({ formApi }) => {
      if (!onFieldErrors) return;
      onFieldErrors(getFieldErrorMessages(formApi.getAllErrors().fields));
    },
    onSubmit: async ({ formApi, value }) => {
      const result = await submitCreateProduct(value);

      if (!result.ok) {
        const { fields, formError, productDetailsErrors } =
          resolveCreateProductFormErrors({
            error: result.error,
            formApi,
            preserveProductDetailsErrors: Boolean(onFieldErrors),
            variants: formApi.state.values.productVariants,
          });

        const detailFields = Object.keys(productDetailsErrors) as Array<
          keyof ProductCommonValues
        >;
        for (const field of detailFields) {
          formApi.getFieldInfo(field);
          if (!formApi.getFieldMeta(field)) {
            formApi.setFieldMeta(field, {
              isValidating: false,
              isTouched: false,
              isBlurred: false,
              isDirty: false,
              errorMap: {},
              errorSourceMap: {},
              _arrayVersion: 0,
              _pendingValidationsCount: 0,
            });
          }
        }

        formApi.setErrorMap({ onSubmit: { fields } });

        if (detailFields.length > 0) {
          onFieldErrors?.(productDetailsErrors);
        }

        if (formError) {
          addToast({ description: formError, type: 'error' });
        }

        return;
      }

      addToast({
        description: `Product ${result.data.name} was created`,
        type: 'success',
      });

      formApi.reset();
      await onCreated();
    },
  });

  const submitProductForm = async () => {
    if (form.state.isSubmitting || form.state.isValidating) {
      return;
    }
    // Dialog Apply defers validation. Refresh errors before handleSubmit's
    // validity guard; handleSubmit validates again when the form is valid.
    await form.validate('submit');
    await form.handleSubmit();
  };

  return { form, submitProductForm };
};
