import type { ApiError, ApiResult } from '@ordero/api-types';
import {
  API_ERROR_CODES,
  API_ERROR_MESSAGES,
  API_FIELD_ERROR_MESSAGES,
  type ApiErrorCode,
  type ApiFieldErrorCode,
} from '@/lib/constants/apiErrorCodes';

export const DEFAULT_FIELD_ERROR_MESSAGE = 'This field needs attention.';

export const getApiErrorMessage = (error: Pick<ApiError, 'code' | 'message'>) =>
  (error.code ? API_ERROR_MESSAGES[error.code as ApiErrorCode] : undefined) ??
  error.message;

export const getApiFieldErrorMessage = (
  code: string,
  fallback = DEFAULT_FIELD_ERROR_MESSAGE
) => API_FIELD_ERROR_MESSAGES[code as ApiFieldErrorCode] ?? fallback;

export const isApiConflict = (result: ApiResult<unknown>) =>
  !result.ok && result.error.status === 409;

export const isVersionConflict = (
  result: ApiResult<unknown>,
  nonVersionConflictCodes?: ReadonlySet<string>
) =>
  !result.ok &&
  result.error.status === 409 &&
  result.error.code !== API_ERROR_CODES.DATA_INTEGRITY_VIOLATION &&
  !(result.error.code && nonVersionConflictCodes?.has(result.error.code));
