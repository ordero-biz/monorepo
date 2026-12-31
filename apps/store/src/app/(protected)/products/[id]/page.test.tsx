import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import { makeQueryClient } from '@/lib/query/queryClient';
import { getServerProductGroup } from '@/lib/server/api/products';
import ProductDetailPage from './page';

vi.mock('@/lib/server/api/products', () => ({
  getServerProductGroup: vi.fn(),
}));

vi.mock('@/features/products', () => ({
  ProductDetail: ({ productId }: { productId: string }) => (
    <div>Product detail {productId}</div>
  ),
}));

const getServerProductGroupMock = vi.mocked(getServerProductGroup);

describe('ProductDetailPage', () => {
  beforeEach(() => {
    getServerProductGroupMock.mockReset();
  });

  it('prefetches the product group and renders ProductDetail', async () => {
    getServerProductGroupMock.mockResolvedValue({
      ok: true,
      data: {
        id: 42,
        name: 'Classic Cotton Tee',
        description: 'Heavyweight cotton',
        status: PRODUCT_STATUS.DRAFT,
        createdAt: '2026-07-03T07:20:30.291Z',
        category: {
          id: 2,
          name: 'Apparel',
          status: 'ACTIVE',
          createdAt: '2026-07-01T07:20:30.291Z',
        },
      },
    });

    const page = await ProductDetailPage({
      params: Promise.resolve({ id: '42' }),
    });

    render(
      <QueryClientProvider client={makeQueryClient()}>
        {page}
      </QueryClientProvider>
    );

    expect(getServerProductGroupMock).toHaveBeenCalledWith('42');
    expect(screen.getByText('Product detail 42')).toBeVisible();
  });
});
