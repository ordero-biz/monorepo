import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getSurpluses } from '@/lib/client/api/surpluses';
import { getSurplusDetailRoute } from '@/lib/client/routes';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { Surplus } from '@/lib/domain/surpluses/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { SurplusesList } from './SurplusesList';

const mocks = vi.hoisted(() => ({
  pathname: '/warehouse/surpluses',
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

vi.mock('@/lib/client/api/surpluses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/surpluses')>(
    '@/lib/client/api/surpluses'
  )),
  getSurpluses: vi.fn(),
}));

const getSurplusesMock = vi.mocked(getSurpluses);

const surplus = {
  id: 1,
  warehouse: { id: 3, name: 'Main warehouse', status: 'ACTIVE' },
  warehouseTransfer: null,
  type: 'MANUAL',
  surplusNumber: 'SUR-001',
  status: SURPLUS_STATUS.DRAFT,
  comment: 'Found on shelf B-4',
  totalPrice: 36.4,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-12-05T10:30:00.000Z',
} satisfies Surplus;

const { setup } = prepareStoreSetup({
  component: SurplusesList,
});

describe('SurplusesList', () => {
  beforeEach(() => {
    getSurplusesMock.mockReset();
    mocks.push.mockReset();
    mocks.searchParams = new URLSearchParams();
  });

  it('renders a loading state while surpluses are loading', () => {
    getSurplusesMock.mockReturnValue(new Promise(() => {}));

    setup();

    expect(screen.getByText('Loading surpluses...')).toBeVisible();
  });

  it('renders an error state and retries loading surpluses', async () => {
    getSurplusesMock
      .mockResolvedValueOnce({
        ok: false,
        error: { status: 500, message: 'Could not load surpluses.' },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          content: [surplus],
          page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
        },
      });
    const user = userEvent.setup();

    setup();

    expect(
      await screen.findByText("We couldn't load your surpluses right now.")
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('SUR-001')).toBeVisible();
    expect(getSurplusesMock).toHaveBeenCalledTimes(2);
  });

  it('renders surplus rows from the API response', async () => {
    getSurplusesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [surplus],
        page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
      },
    });

    setup();

    expect(
      await screen.findByRole('table', { name: 'Surpluses list' })
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'SUR-001' })).toHaveAttribute(
      'href',
      getSurplusDetailRoute(1)
    );
    expect(screen.queryByText('Found on shelf B-4')).not.toBeInTheDocument();
    expect(screen.getByText('Main warehouse')).toBeVisible();
    expect(screen.getByText('$36.40')).toBeVisible();
    expect(screen.getByText('Draft')).toBeVisible();
    expect(screen.getByText('05 Dec 2026')).toBeVisible();
    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent)
    ).toEqual([
      'Surplus number',
      'Warehouse',
      'Status',
      'Surplus value',
      'Created at',
    ]);
  });

  it('requests surpluses with pagination input', async () => {
    getSurplusesMock.mockResolvedValue({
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
      expect(getSurplusesMock).toHaveBeenCalledWith(paginationInput);
    });
  });

  it('renders an empty state when there are no surpluses', async () => {
    getSurplusesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
      },
    });

    setup();

    expect(await screen.findByText('No surpluses found.')).toBeVisible();
  });

  it('pushes pagination changes to the URL', async () => {
    mocks.searchParams = new URLSearchParams(
      'page=1&size=25&sort=createdAt%2Cdesc'
    );
    getSurplusesMock.mockResolvedValue({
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
      '/warehouse/surpluses?page=2&size=25&sort=createdAt%2Cdesc',
      { scroll: false }
    );
  });

  it('sorts rows by Surplus value and Created at', async () => {
    const firstSurplus = {
      ...surplus,
      id: 1,
      surplusNumber: 'SUR-001',
      totalPrice: 50,
      createdAt: '2026-12-05T10:30:00.000Z',
    } satisfies Surplus;
    const secondSurplus = {
      ...surplus,
      id: 2,
      surplusNumber: 'SUR-002',
      totalPrice: 20,
      createdAt: '2026-12-06T10:30:00.000Z',
    } satisfies Surplus;
    getSurplusesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [firstSurplus, secondSurplus],
        page: { size: 10, number: 0, totalElements: 2, totalPages: 1 },
      },
    });
    const user = userEvent.setup();

    setup();

    await screen.findByText('SUR-001');

    expect(
      screen.queryByRole('button', { name: /Surplus number/i })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Surplus value/i }));

    let rowsByValue = screen.getAllByRole('row').slice(1);
    expect(rowsByValue[0]).toHaveTextContent('SUR-001');
    expect(rowsByValue[1]).toHaveTextContent('SUR-002');

    await user.click(screen.getByRole('button', { name: /Surplus value/i }));

    rowsByValue = screen.getAllByRole('row').slice(1);
    expect(rowsByValue[0]).toHaveTextContent('SUR-002');
    expect(rowsByValue[1]).toHaveTextContent('SUR-001');

    await user.click(screen.getByRole('button', { name: /Created at/i }));

    let rowsByDate = screen.getAllByRole('row').slice(1);
    expect(rowsByDate[0]).toHaveTextContent('SUR-001');
    expect(rowsByDate[1]).toHaveTextContent('SUR-002');

    await user.click(screen.getByRole('button', { name: /Created at/i }));

    rowsByDate = screen.getAllByRole('row').slice(1);
    expect(rowsByDate[0]).toHaveTextContent('SUR-002');
    expect(rowsByDate[1]).toHaveTextContent('SUR-001');
  });
});
