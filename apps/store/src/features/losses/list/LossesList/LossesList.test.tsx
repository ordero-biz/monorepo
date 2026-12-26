import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getLosses } from '@/lib/client/api/losses';
import { getLossDetailRoute } from '@/lib/client/routes';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { Loss } from '@/lib/domain/losses/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { LossesList } from './LossesList';

const mocks = vi.hoisted(() => ({
  pathname: '/warehouse/losses',
  push: vi.fn(),
  searchParams: new URLSearchParams(),
}));

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  usePathname: () => mocks.pathname,
  useRouter: () => ({ push: mocks.push }),
  useSearchParams: () => mocks.searchParams,
}));

vi.mock('@/lib/client/api/losses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/losses')>(
    '@/lib/client/api/losses'
  )),
  getLosses: vi.fn(),
}));

const getLossesMock = vi.mocked(getLosses);

const loss = {
  id: 1,
  warehouse: { id: 3, name: 'Main warehouse', status: 'ACTIVE' },
  lossNumber: 'LOS-001',
  warehouseTransfer: null,
  type: 'MANUAL',
  status: LOSS_STATUS.COMPLETED,
  comment: 'Damaged in storage',
  totalPrice: 36.4,
  completedAt: '2026-12-05T11:00:00.000Z',
  completedBy: 'owner@example.test',
  createdAt: '2026-12-05T10:30:00.000Z',
} satisfies Loss;

const { setup } = prepareStoreSetup({
  component: LossesList,
});

describe('LossesList', () => {
  beforeEach(() => {
    getLossesMock.mockReset();
    mocks.push.mockReset();
    mocks.searchParams = new URLSearchParams();
  });

  it('renders a loading state while losses are loading', () => {
    getLossesMock.mockReturnValue(new Promise(() => {}));

    setup();

    expect(screen.getByText('Loading losses...')).toBeVisible();
  });

  it('renders an error state and retries loading losses', async () => {
    getLossesMock
      .mockResolvedValueOnce({
        ok: false,
        error: { status: 500, message: 'Could not load losses.' },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          content: [loss],
          page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
        },
      });
    const user = userEvent.setup();

    setup();

    expect(
      await screen.findByText("We couldn't load your losses right now.")
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('LOS-001')).toBeVisible();
    expect(getLossesMock).toHaveBeenCalledTimes(2);
  });

  it('renders loss rows from the API response', async () => {
    getLossesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [loss],
        page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
      },
    });

    setup();

    expect(
      await screen.findByRole('table', { name: 'Losses list' })
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'LOS-001' })).toHaveAttribute(
      'href',
      getLossDetailRoute(1)
    );
    expect(screen.queryByText('Damaged in storage')).not.toBeInTheDocument();
    expect(screen.getByText('Main warehouse')).toBeVisible();
    expect(screen.getByText('$36.40')).toBeVisible();
    expect(screen.getByText('Completed')).toBeVisible();
    expect(screen.getByText('05 Dec 2026')).toBeVisible();
    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent)
    ).toEqual([
      'Loss number',
      'Warehouse',
      'Status',
      'Loss value',
      'Created at',
    ]);
  });

  it('hides the value of draft losses until they are completed', async () => {
    getLossesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [
          {
            ...loss,
            status: LOSS_STATUS.DRAFT,
            totalPrice: 0,
            completedAt: null,
            completedBy: null,
          },
        ],
        page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
      },
    });

    setup();

    expect(await screen.findByText('Draft')).toBeVisible();
    expect(screen.queryByText('$0.00')).not.toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '-' })).toBeVisible();
  });

  it('falls back to "-" when optional response fields are missing', async () => {
    getLossesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [
          {
            ...loss,
            warehouse: undefined as unknown as Loss['warehouse'],
            totalPrice: null as unknown as number,
          },
        ],
        page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
      },
    });

    setup();

    expect(await screen.findByText('LOS-001')).toBeVisible();
    expect(screen.getAllByRole('cell', { name: '-' })).toHaveLength(2);
  });

  it('requests losses with pagination input', async () => {
    getLossesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: { size: 10, number: 1, totalElements: 0, totalPages: 0 },
      },
    });

    const { paginationInput } = setup({
      paginationInput: { page: 2, size: 10, sort: ['createdAt,desc'] },
    });

    await waitFor(() => {
      expect(getLossesMock).toHaveBeenCalledWith(paginationInput);
    });
  });

  it('renders an empty state when there are no losses', async () => {
    getLossesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
      },
    });

    setup();

    expect(await screen.findByText('No losses found.')).toBeVisible();
  });

  it('pushes pagination changes to the URL', async () => {
    mocks.searchParams = new URLSearchParams(
      'page=1&size=25&sort=createdAt%2Cdesc'
    );
    getLossesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: { size: 10, number: 0, totalElements: 51, totalPages: 3 },
      },
    });
    const user = userEvent.setup();

    setup({
      paginationInput: { page: 1, size: 10, sort: ['createdAt,desc'] },
    });

    await user.click(
      await screen.findByRole('button', { name: 'Go to next page' })
    );

    expect(mocks.push).toHaveBeenCalledWith(
      '/warehouse/losses?page=2&size=25&sort=createdAt%2Cdesc',
      { scroll: false }
    );
  });

  it('sorts rows by Loss value and Created at', async () => {
    const firstLoss = {
      ...loss,
      id: 1,
      lossNumber: 'LOS-001',
      totalPrice: 50,
      createdAt: '2026-12-05T10:30:00.000Z',
    } satisfies Loss;
    const secondLoss = {
      ...loss,
      id: 2,
      lossNumber: 'LOS-002',
      totalPrice: 20,
      createdAt: '2026-12-06T10:30:00.000Z',
    } satisfies Loss;
    getLossesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [firstLoss, secondLoss],
        page: { size: 10, number: 0, totalElements: 2, totalPages: 1 },
      },
    });
    const user = userEvent.setup();

    setup();

    await screen.findByText('LOS-001');

    expect(
      screen.queryByRole('button', { name: /Loss number/i })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Loss value/i }));

    let rowsByValue = screen.getAllByRole('row').slice(1);
    expect(rowsByValue[0]).toHaveTextContent('LOS-001');
    expect(rowsByValue[1]).toHaveTextContent('LOS-002');

    await user.click(screen.getByRole('button', { name: /Loss value/i }));

    rowsByValue = screen.getAllByRole('row').slice(1);
    expect(rowsByValue[0]).toHaveTextContent('LOS-002');
    expect(rowsByValue[1]).toHaveTextContent('LOS-001');

    await user.click(screen.getByRole('button', { name: /Created at/i }));

    let rowsByDate = screen.getAllByRole('row').slice(1);
    expect(rowsByDate[0]).toHaveTextContent('LOS-001');
    expect(rowsByDate[1]).toHaveTextContent('LOS-002');

    await user.click(screen.getByRole('button', { name: /Created at/i }));

    rowsByDate = screen.getAllByRole('row').slice(1);
    expect(rowsByDate[0]).toHaveTextContent('LOS-002');
    expect(rowsByDate[1]).toHaveTextContent('LOS-001');
  });
});
