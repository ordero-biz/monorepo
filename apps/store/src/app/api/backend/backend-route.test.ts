import { AUTH_TOKEN_COOKIE_NAME } from '@ordero/next-api/server';
import { NextRequest } from 'next/server';
import { sendBackendRequest } from '@/lib/server/fetch';
import { GET, POST } from './[...path]/route';

const { sendBackendRequestMock } = vi.hoisted(() => ({
  sendBackendRequestMock: vi.fn(),
}));

vi.mock('@/lib/server/fetch', () => ({
  sendBackendRequest: sendBackendRequestMock,
}));

const sendBackendRequestMocked = vi.mocked(sendBackendRequest);

describe('backend proxy route handler', () => {
  beforeEach(() => {
    sendBackendRequestMocked.mockReset();
  });

  it('rejects unauthenticated requests without contacting the backend', async () => {
    const response = await GET(
      new NextRequest('http://localhost/api/backend/orders'),
      {
        params: Promise.resolve({
          path: ['orders'],
        }),
      }
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toStrictEqual({
      status: 401,
      message: 'Authentication required.',
    });
    expect(sendBackendRequestMocked).not.toHaveBeenCalled();
  });

  it('forwards authenticated requests to the backend helper', async () => {
    sendBackendRequestMocked.mockResolvedValue({
      ok: true,
      response: new Response(
        JSON.stringify({
          items: [],
        })
      ),
    });

    const response = await GET(
      new NextRequest('http://localhost/api/backend/orders?status=open', {
        headers: {
          origin: 'https://tenant.example.test',
          'x-forwarded-host': 'tenant.example.test',
          cookie: `${AUTH_TOKEN_COOKIE_NAME}=jwt-token`,
        },
      }),
      {
        params: Promise.resolve({
          path: ['orders'],
        }),
      }
    );

    await expect(response.json()).resolves.toStrictEqual({
      items: [],
    });
    expect(sendBackendRequestMocked).toHaveBeenCalledWith(
      expect.objectContaining({
        path: 'orders',
        search: '?status=open',
        token: 'jwt-token',
        init: expect.objectContaining({
          body: undefined,
          headers: expect.any(Headers),
          method: 'GET',
        }),
      })
    );
    const [backendRequest] = sendBackendRequestMocked.mock.calls[0] ?? [];
    const requestInit = backendRequest?.init;

    expect(requestInit).toBeDefined();
    expect(new Headers(requestInit?.headers).get('Origin')).toBe(
      'https://tenant.example.test'
    );
  });

  it('forwards request bodies for mutations', async () => {
    sendBackendRequestMocked.mockResolvedValue({
      ok: true,
      response: new Response(
        JSON.stringify({
          ok: true,
        })
      ),
    });

    await POST(
      new NextRequest('http://localhost/api/backend/orders', {
        body: JSON.stringify({
          name: 'Order 1',
        }),
        headers: {
          'content-type': 'application/json',
          cookie: `${AUTH_TOKEN_COOKIE_NAME}=jwt-token`,
        },
        method: 'POST',
      }),
      {
        params: Promise.resolve({
          path: ['orders'],
        }),
      }
    );
    const [backendRequest] = sendBackendRequestMocked.mock.calls[0] ?? [];
    const requestInit = backendRequest?.init;

    expect(requestInit).toBeDefined();
    expect(requestInit?.body).toBeInstanceOf(ReadableStream);
    expect(new Headers(requestInit?.headers).get('Content-Type')).toBe(
      'application/json'
    );
    expect(requestInit?.method).toBe('POST');
  });

  it('preserves successful backend status codes and headers', async () => {
    sendBackendRequestMocked.mockResolvedValue({
      ok: true,
      response: new Response(
        JSON.stringify({
          id: 'order-1',
        }),
        {
          status: 201,
          headers: {
            'content-type': 'application/json',
            location: 'https://backend.example.test/orders/order-1',
          },
        }
      ),
    });

    const response = await POST(
      new NextRequest('http://localhost/api/backend/orders', {
        body: JSON.stringify({
          name: 'Order 1',
        }),
        headers: {
          'content-type': 'application/json',
          cookie: `${AUTH_TOKEN_COOKIE_NAME}=jwt-token`,
        },
        method: 'POST',
      }),
      {
        params: Promise.resolve({
          path: ['orders'],
        }),
      }
    );

    expect(response.status).toBe(201);
    expect(response.headers.get('location')).toBe(
      'https://backend.example.test/orders/order-1'
    );
    await expect(response.json()).resolves.toStrictEqual({
      id: 'order-1',
    });
  });

  it('passes raw backend 4xx error responses through without stripping fields', async () => {
    const rawProblemDetail = {
      instance: '/api/v1/categories',
      status: 400,
      title: 'Bad Request',
      code: 'VALIDATION_ERROR',
      details: {
        name: { code: 'CATEGORY_NAME_MUST_NOT_BE_BLANK' },
      },
    };

    sendBackendRequestMocked.mockResolvedValue({
      ok: true,
      response: new Response(JSON.stringify(rawProblemDetail), {
        status: 400,
        headers: {
          'content-type': 'application/problem+json',
          'content-encoding': 'gzip',
          'set-cookie': 'upstream_session=secret; Path=/',
        },
      }),
    });

    const response = await POST(
      new NextRequest('http://localhost/api/backend/api/v1/categories', {
        body: JSON.stringify({ name: '', status: 'DRAFT' }),
        headers: {
          'content-type': 'application/json',
          cookie: `${AUTH_TOKEN_COOKIE_NAME}=jwt-token`,
        },
        method: 'POST',
      }),
      {
        params: Promise.resolve({
          path: ['api', 'v1', 'categories'],
        }),
      }
    );

    expect(response.status).toBe(400);
    expect(response.headers.get('content-type')).toBe(
      'application/problem+json'
    );
    expect(response.headers.get('content-encoding')).toBeNull();
    expect(response.headers.get('set-cookie')).toBeNull();
    await expect(response.json()).resolves.toStrictEqual(rawProblemDetail);
  });

  it('clears the auth cookie while preserving the raw body when the backend returns 401', async () => {
    sendBackendRequestMocked.mockResolvedValue({
      ok: true,
      response: new Response(
        JSON.stringify({
          detail: 'Token expired.',
          status: 401,
        }),
        {
          status: 401,
          headers: {
            'content-type': 'application/json',
          },
        }
      ),
    });

    const response = await GET(
      new NextRequest('http://localhost/api/backend/orders', {
        headers: {
          cookie: `${AUTH_TOKEN_COOKIE_NAME}=jwt-token`,
        },
      }),
      {
        params: Promise.resolve({
          path: ['orders'],
        }),
      }
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toStrictEqual({
      detail: 'Token expired.',
      status: 401,
    });
    expect(response.headers.get('set-cookie')).toContain(
      `${AUTH_TOKEN_COOKIE_NAME}=`
    );
    expect(response.headers.get('set-cookie')).toContain('Max-Age=0');
  });

  it('returns a normalized 500 error when the backend cannot be reached', async () => {
    sendBackendRequestMocked.mockResolvedValue({
      ok: false,
      error: {
        status: 500,
        message: 'connect ECONNREFUSED',
      },
    });

    const response = await GET(
      new NextRequest('http://localhost/api/backend/orders', {
        headers: {
          cookie: `${AUTH_TOKEN_COOKIE_NAME}=jwt-token`,
        },
      }),
      {
        params: Promise.resolve({
          path: ['orders'],
        }),
      }
    );

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toStrictEqual({
      status: 500,
      message: 'connect ECONNREFUSED',
    });
  });
});
