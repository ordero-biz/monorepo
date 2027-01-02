import { useToastManager } from '@ordero/ui';
import { revalidateLogic, useForm } from '@tanstack/react-form';
import { API_ERROR_MESSAGES } from '@/lib/constants/apiErrorCodes';
import { getFieldErrorMessages } from '@/lib/utils/form/error/getFieldErrorMessages';
import { splitMountedFormErrors } from '@/lib/utils/form/error/mapApiFormError';
import { createProductVariantsCreationDefaultValues } from '../constants';
import type { ProductVariantsCreationValues } from '../types';
import { mapVariantErrors } from '../utils/entryCollection';
import { getProductDetailsErrors } from '../utils/getProductDetailsErrors';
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
        const mappedFields = mapVariantErrors(
          formApi.state.values.productVariants,
          (result.error.fieldErrors ?? {}) as Record<string, string>
        );
        const { productVariants: variantErrors, ...headerErrors } =
          mappedFields;
        const hasRawFieldErrors = Boolean(
          result.error.fieldErrors &&
            Object.keys(result.error.fieldErrors).length > 0
        );
        const hasMappedErrors =
          Object.keys(headerErrors).length > 0 || Boolean(variantErrors);
        const initialFormError =
          result.error.formError ||
          (hasRawFieldErrors && !hasMappedErrors
            ? API_ERROR_MESSAGES.VALIDATION_ERROR
            : undefined);

        const productDetailsErrors = getProductDetailsErrors(
          headerErrors as Record<string, string>
        );
        const remainingHeaderErrors = Object.fromEntries(
          Object.entries(headerErrors as Record<string, string>).filter(
            ([field]) => !(field in productDetailsErrors)
          )
        );

        const mountedHeaders = splitMountedFormErrors(formApi, {
          ...(Object.keys(remainingHeaderErrors).length > 0
            ? { fieldErrors: remainingHeaderErrors }
            : {}),
          formError: initialFormError,
        });
        const fields = {
          ...productDetailsErrors,
          ...(mountedHeaders.fieldErrors ?? {}),
          ...(variantErrors ? { productVariants: variantErrors } : {}),
        };

        formApi.setErrorMap({
          onSubmit: { fields },
        });

        if (Object.keys(productDetailsErrors).length > 0) {
          onFieldErrors?.(productDetailsErrors);
        }

        if (mountedHeaders.formError) {
          addToast({
            description: mountedHeaders.formError,
            type: 'error',
          });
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
