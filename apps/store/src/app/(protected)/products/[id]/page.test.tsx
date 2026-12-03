import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { makeQueryClient } from '@/lib/query/queryClient';
import { getServerProductGroup } from '@/lib/server/api/products';
import ProductDetailPage from './page';

vi.mock('@/lib/server/api/products', async () => ({
  ...(await vi.importActual<typeof import('@/lib/server/api/products')>(
    '@/lib/server/api/products'
  )),
  getServerProductGroup: vi.fn(),
}));

vi.mock('@/features/products', async () => ({
  ...(await vi.importActual<typeof import('@/features/products')>(
    '@/features/products'
  )),
  ProductDetail: ({
    initialVariantId,
    productId,
  }: {
    initialVariantId?: string;
    productId: string;
  }) => (
    <div>
      Product detail {productId}
      {initialVariantId ? ` variant:${initialVariantId}` : ''}
    </div>
  ),
}));

const getServerProductGroupMock = vi.mocked(getServerProductGroup);

describe('ProductDetailPage', () => {
  beforeEach(() => {
    getServerProductGroupMock.mockReset();
  });

  it('prefetches the product group and forwards route params', async () => {
    getServerProductGroupMock.mockResolvedValue({
      ok: true,
      data: {
        id: 42,
        name: 'Classic Cotton Tee',
        description: 'Heavyweight cotton',
        status: 'DRAFT',
        createdAt: '2026-07-03T07:20:30.291Z',
        category: {
          id: 2,
          name: 'Apparel',
          createdAt: '2026-07-01T07:20:30.291Z',
        },
      },
    });

    const page = await ProductDetailPage({
      params: Promise.resolve({ id: '42' }),
      searchParams: Promise.resolve({ variant: 'var-1' }),
    });

    render(
      <QueryClientProvider client={makeQueryClient()}>
        {page}
      </QueryClientProvider>
    );

    expect(getServerProductGroupMock).toHaveBeenCalledWith('42');
    expect(screen.getByText('Product detail 42 variant:var-1')).toBeVisible();
  });
});
