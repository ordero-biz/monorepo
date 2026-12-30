import type { ApiError } from '@ordero/api-types';

type ErrorResponseBody = {
  detail?: unknown;
  title?: unknown;
  message?: unknown;
  code?: unknown;
  details?: unknown;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const normalizeDetails = (details: unknown) => {
  if (!isRecord(details) || Object.keys(details).length === 0) {
    return undefined;
  }

  return details;
};

const getMessageFromBody = (body: unknown, fallback: string) => {
  if (!isRecord(body)) {
    return fallback;
  }

  const errorBody = body as ErrorResponseBody;

  if (typeof errorBody.detail === 'string' && errorBody.detail.length > 0) {
    return errorBody.detail;
  }

  if (typeof errorBody.message === 'string' && errorBody.message.length > 0) {
    return errorBody.message;
  }

  if (typeof errorBody.title === 'string' && errorBody.title.length > 0) {
    return errorBody.title;
  }

  return fallback;
};

export const parseResponseBody = async <T = unknown>(
  response: Response
): Promise<T> => {
  const text = await response.text();

  if (!text) {
    return undefined as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    return text as T;
  }
};

export const getApiErrorFromResponse = async (
  response: Response
): Promise<ApiError> => {
  const body = await parseResponseBody<unknown>(response);
  const fallbackMessage =
    response.statusText || `Request failed with status ${response.status}.`;
  const details = isRecord(body) ? normalizeDetails(body.details) : undefined;

  return {
    status: response.status,
    message: getMessageFromBody(body, fallbackMessage),
    code:
      isRecord(body) && typeof body.code === 'string' ? body.code : undefined,
    ...(details ? { details } : {}),
  };
};
