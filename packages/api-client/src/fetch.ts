'use client';

import type { ApiError, ApiResult } from '@ordero/api-types';

export type ApiFetchOptions = Omit<RequestInit, 'body'> & {
  body?: BodyInit | Record<string, unknown>;
};

const isJsonObjectBody = (
  body: ApiFetchOptions['body']
): body is Record<string, unknown> =>
  Boolean(body) &&
  typeof body === 'object' &&
  !(body instanceof FormData) &&
  !(body instanceof Blob) &&
  !(body instanceof URLSearchParams) &&
  !(body instanceof ArrayBuffer) &&
  !ArrayBuffer.isView(body);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const getResponseBody = async (response: Response) => {
  const text = await response.text();

  if (!text) {
    return undefined;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
};

const getMessageFromBody = (body: unknown, fallback: string) => {
  if (!isRecord(body)) {
    return fallback;
  }

  if (typeof body.detail === 'string' && body.detail.length > 0) {
    return body.detail;
  }

  if (typeof body.message === 'string' && body.message.length > 0) {
    return body.message;
  }

  if (typeof body.title === 'string' && body.title.length > 0) {
    return body.title;
  }

  return fallback;
};

const getApiError = async (response: Response): Promise<ApiError> => {
  const body = await getResponseBody(response);
  const details =
    isRecord(body) &&
    isRecord(body.details) &&
    Object.keys(body.details).length > 0
      ? body.details
      : undefined;

  return {
    status: response.status,
    message: getMessageFromBody(
      body,
      response.statusText || `Request failed with status ${response.status}.`
    ),
    code:
      isRecord(body) && typeof body.code === 'string' ? body.code : undefined,
    ...(details ? { details } : {}),
  };
};

export const apiFetch = async <T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<ApiResult<T>> => {
  const headers = new Headers(options.headers);
  const body = isJsonObjectBody(options.body)
    ? JSON.stringify(options.body)
    : options.body;

  if (isJsonObjectBody(options.body) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;

  try {
    response = await fetch(path, {
      ...options,
      body,
      headers,
      cache: 'no-store',
    });
  } catch (error) {
    return {
      ok: false,
      error: {
        status: 500,
        message:
          error instanceof Error
            ? error.message
            : 'Unable to complete request.',
      },
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      error: await getApiError(response),
    };
  }

  return {
    ok: true,
    data: (await getResponseBody(response)) as T,
  };
};
