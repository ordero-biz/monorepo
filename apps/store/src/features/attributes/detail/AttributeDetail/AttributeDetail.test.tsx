import { act, screen } from '@testing-library/react';
import { getAttribute } from '@/lib/client/api/attributes';
import { ATTRIBUTE_STATUS } from '@/lib/domain/attributes/constants';
import { attributesQueryKeys } from '@/lib/query/attributes/attributesQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { AttributeDetail } from './AttributeDetail';

vi.mock('@/lib/client/api/attributes', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/attributes')>(
    '@/lib/client/api/attributes'
  )),
  getAttribute: vi.fn(),
}));

const getAttributeMock = vi.mocked(getAttribute);

vi.mock('./AttributeDetailHeader', () => ({
  AttributeDetailHeader: ({ attributeId }: { attributeId: string }) => (
    <div>Attribute header {attributeId}</div>
  ),
}));

vi.mock('./AttributeDetailValues', () => ({
  AttributeDetailValues: ({ attributeId }: { attributeId: string }) => (
    <div>Attribute values {attributeId}</div>
  ),
}));

const { setup } = prepareStoreSetup({
  component: AttributeDetail,
  props: {
    attributeId: '7',
  },
});

describe('AttributeDetail', () => {
  beforeEach(() => {
    getAttributeMock.mockReset();
  });

  it('composes the attribute header, draft status banner, and values sections for a draft attribute', async () => {
    getAttributeMock.mockResolvedValue({
      ok: true,
      data: {
        id: 7,
        name: 'Color',
        sortOrder: 1,
        status: ATTRIBUTE_STATUS.DRAFT,
        createdAt: '2026-07-01T10:00:00Z',
      },
    });

    setup();

    expect(screen.getByText('Attribute header 7')).toBeVisible();
    expect(screen.getByText('Attribute values 7')).toBeVisible();
    expect(await screen.findByRole('note')).toHaveTextContent(
      'Draft. This attribute cannot be assigned to products, and its values cannot be activated until you activate the attribute.'
    );
  });

  it('hides the draft status banner when the attribute is active', async () => {
    getAttributeMock.mockResolvedValue({
      ok: true,
      data: {
        id: 7,
        name: 'Color',
        sortOrder: 1,
        status: ATTRIBUTE_STATUS.ACTIVE,
        createdAt: '2026-07-01T10:00:00Z',
      },
    });

    setup();

    expect(screen.getByText('Attribute header 7')).toBeVisible();
    expect(screen.getByText('Attribute values 7')).toBeVisible();
    await vi.waitFor(() => expect(getAttributeMock).toHaveBeenCalledOnce());
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('hides the draft status banner when refetching the attribute fails', async () => {
    getAttributeMock
      .mockResolvedValueOnce({
        ok: true,
        data: {
          id: 7,
          name: 'Color',
          sortOrder: 1,
          status: ATTRIBUTE_STATUS.DRAFT,
          createdAt: '2026-07-01T10:00:00Z',
        },
      })
      .mockResolvedValueOnce({
        ok: false,
        error: {
          status: 500,
          code: 'SERVER_ERROR',
          message: 'Failed to load attribute',
        },
      });

    const { queryClient } = setup();

    expect(await screen.findByRole('note')).toBeVisible();

    await act(() =>
      queryClient.invalidateQueries({
        queryKey: attributesQueryKeys.detail('7'),
      })
    );

    await vi.waitFor(() =>
      expect(screen.queryByRole('note')).not.toBeInTheDocument()
    );
  });
});
