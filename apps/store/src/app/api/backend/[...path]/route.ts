import { clearAuthCookie, getTokenFromRequest } from '@ordero/next-api/server';
import { type NextRequest, NextResponse } from 'next/server';
import { sendBackendRequest } from '@/lib/server/fetch';

type BackendRouteContext = {
  params: Promise<{
    path: string[];
  }>;
};

const handleBackendRequest = async (
  request: NextRequest,
  context: BackendRouteContext
) => {
  const token = getTokenFromRequest(request);

  if (!token) {
    return NextResponse.json(
      {
        status: 401,
        message: 'Authentication required.',
      },
      { status: 401 }
    );
  }

  const { path } = await context.params;
  const result = await sendBackendRequest({
    path: path.join('/'),
    search: request.nextUrl.search,
    token,
    init: {
      method: request.method,
      headers: request.headers,
      body: request.body ?? undefined,
    },
  });

  if (!result.ok) {
    return NextResponse.json(result.error, {
      status: result.error.status,
    });
  }

  if (!result.response.ok) {
    const headers = new Headers();
    const contentType = result.response.headers.get('content-type');

    if (contentType) {
      headers.set('content-type', contentType);
    }

    const response = new NextResponse(result.response.body, {
      status: result.response.status,
      statusText: result.response.statusText,
      headers,
    });

    if (result.response.status === 401) {
      clearAuthCookie(response);
    }

    return response;
  }

  return result.response;
};

export const GET = handleBackendRequest;
export const POST = handleBackendRequest;
export const PUT = handleBackendRequest;
export const PATCH = handleBackendRequest;
export const DELETE = handleBackendRequest;
