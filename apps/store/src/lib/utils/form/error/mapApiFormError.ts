import type { ApiError } from '@ordero/api-types';
import {
  API_ERROR_CODES,
  API_ERROR_MESSAGES,
} from '@/lib/constants/apiErrorCodes';
import {
  DEFAULT_FIELD_ERROR_MESSAGE,
  getApiErrorMessage,
  getApiFieldErrorMessage,
} from '@/lib/utils/apiError';

export type MappedFormApiError<TFieldName extends string = string> = {
  fieldErrors?: Partial<Record<TFieldName, string>>;
  formError?: string;
};

export type ApiErrorCodeMapping<TFieldName extends string = string> =
  | TFieldName
  | {
      field?: TFieldName;
      message?: string;
    };

export type MapApiFormErrorOptions<TFieldName extends string = string> = {
  fieldNameMap?:
    | Record<string, TFieldName>
    | ((wireField: string) => TFieldName);
  codeMap?: Partial<Record<string, ApiErrorCodeMapping<TFieldName>>>;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const resolveFieldName = <TFieldName extends string>(
  wireField: string,
  fieldNameMap?: MapApiFormErrorOptions<TFieldName>['fieldNameMap']
): TFieldName => {
  if (typeof fieldNameMap === 'function') {
    return fieldNameMap(wireField);
  }

  return (fieldNameMap?.[wireField] ?? wireField) as TFieldName;
};

export const mapApiFormError = <TFieldName extends string = string>(
  error: ApiError,
  options: MapApiFormErrorOptions<TFieldName> = {}
): MappedFormApiError<TFieldName> => {
  if (error.code === API_ERROR_CODES.VALIDATION_ERROR && error.details) {
    const fieldErrors: Partial<Record<TFieldName, string>> = {};

    for (const [wireField, value] of Object.entries(error.details)) {
      if (isRecord(value) && typeof value.code === 'string') {
        const formField = resolveFieldName(wireField, options.fieldNameMap);
        fieldErrors[formField] = getApiFieldErrorMessage(value.code);
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return { fieldErrors };
    }
  }

  const codeEntry = error.code ? options.codeMap?.[error.code] : undefined;
  const targetField =
    typeof codeEntry === 'string' ? codeEntry : codeEntry?.field;
  const message =
    (typeof codeEntry === 'object' ? codeEntry.message : undefined) ??
    getApiErrorMessage(error);

  if (targetField) {
    return {
      fieldErrors: { [targetField]: message } as Partial<
        Record<TFieldName, string>
      >,
    };
  }

  return { formError: message };
};

type FormApiWithFieldInfo = {
  fieldInfo: Record<string, { instance?: unknown } | undefined>;
};

export const splitMountedFormErrors = <TFieldName extends string>(
  formApi: FormApiWithFieldInfo,
  error: MappedFormApiError<TFieldName>
): MappedFormApiError<TFieldName> => {
  if (!error.fieldErrors) {
    return error;
  }

  const mountedFields = new Set(
    Object.entries(formApi.fieldInfo).flatMap(([field, info]) =>
      info?.instance ? [field] : []
    )
  );

  if (mountedFields.size === 0) {
    return error;
  }

  const mountedFieldErrors: Partial<Record<TFieldName, string>> = {};
  const unmountedMessages: string[] = [];

  for (const [field, message] of Object.entries(error.fieldErrors)) {
    if (typeof message !== 'string') {
      continue;
    }

    if (mountedFields.has(field)) {
      mountedFieldErrors[field as TFieldName] = message;
    } else {
      unmountedMessages.push(
        message === DEFAULT_FIELD_ERROR_MESSAGE
          ? API_ERROR_MESSAGES.VALIDATION_ERROR
          : message
      );
    }
  }

  return {
    ...(Object.keys(mountedFieldErrors).length > 0
      ? { fieldErrors: mountedFieldErrors }
      : {}),
    formError:
      error.formError ??
      (unmountedMessages.length > 0
        ? Array.from(new Set(unmountedMessages)).join(' ')
        : undefined),
  };
};

type FormApiWithErrorMap<TFieldName extends string> = FormApiWithFieldInfo & {
  setErrorMap: (errorMap: {
    onSubmit: { fields: Partial<Record<TFieldName, string>> };
  }) => void;
};

export const applyMountedFormErrors = <TFieldName extends string>(
  formApi: FormApiWithErrorMap<TFieldName>,
  error: MappedFormApiError<TFieldName>,
  onFormError?: (message: string) => void
) => {
  const { fieldErrors, formError } = splitMountedFormErrors(formApi, error);

  formApi.setErrorMap({
    onSubmit: {
      fields: fieldErrors ?? {},
    },
  });

  if (formError) {
    onFormError?.(formError);
  }

  return { fieldErrors, formError };
};
