'use client';

import type { ApiResult } from '@ordero/api-types';
import { getApiErrorFromResponse, parseResponseBody } from './error';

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
      error: await getApiErrorFromResponse(response),
    };
  }

  return {
    ok: true,
    data: await parseResponseBody<T>(response),
  };
};
