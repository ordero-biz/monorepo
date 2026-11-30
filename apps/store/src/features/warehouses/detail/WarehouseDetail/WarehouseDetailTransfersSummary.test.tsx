import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getWarehouseTransfersSummary } from '@/lib/client/api/warehouses';
import type { WarehouseTransferSummary } from '@/lib/domain/warehouses/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import type { WarehouseDetailTransfersSummaryProps } from './types';
import { WarehouseDetailTransfersSummary } from './WarehouseDetailTransfersSummary';

vi.mock('@/lib/client/api/warehouses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/warehouses')>(
    '@/lib/client/api/warehouses'
  )),
  getWarehouseTransfersSummary: vi.fn(),
}));

const getWarehouseTransfersSummaryMock = vi.mocked(
  getWarehouseTransfersSummary
);
const onFilterChange = vi.fn();

const { setup } = prepareStoreSetup<WarehouseDetailTransfersSummaryProps>({
  component: WarehouseDetailTransfersSummary,
  props: { warehouseId: '1', onFilterChange },
});

const getSummaryButtons = async () =>
  within(
    await screen.findByRole('region', { name: 'Transfers summary' })
  ).getAllByRole('button');

describe('WarehouseDetailTransfersSummary', () => {
  beforeEach(() => {
    getWarehouseTransfersSummaryMock.mockReset();
    onFilterChange.mockReset();
  });

  it('requests only the statuses that need attention', async () => {
    getWarehouseTransfersSummaryMock.mockResolvedValue({
      ok: true,
      data: { incoming: [], outgoing: [] },
    });

    setup();

    await vi.waitFor(() =>
      expect(getWarehouseTransfersSummaryMock).toHaveBeenCalledWith('1', [
        'IN_TRANSIT',
        'REJECTED',
        'DRAFT',
      ])
    );
  });

  it('renders non-empty direction and status pairs in one card', async () => {
    getWarehouseTransfersSummaryMock.mockResolvedValue({
      ok: true,
      data: {
        incoming: [
          { status: 'DRAFT', count: 5 },
          { status: 'REJECTED', count: 1 },
          { status: 'IN_TRANSIT', count: 2 },
        ],
        outgoing: [
          { status: 'DRAFT', count: 3 },
          { status: 'REJECTED', count: 0 },
        ],
      },
    });

    setup();

    expect(
      (await getSummaryButtons()).map((button) => button.textContent)
    ).toEqual([
      'IncomingIn transit2',
      'IncomingRejected1',
      'IncomingDraft5',
      'OutgoingDraft3',
    ]);
  });

  it('ignores a direction missing from the response', async () => {
    getWarehouseTransfersSummaryMock.mockResolvedValue({
      ok: true,
      data: {
        outgoing: [{ status: 'DRAFT', count: 4 }],
      } as unknown as WarehouseTransferSummary,
    });

    setup();

    expect(
      (await getSummaryButtons()).map((button) => button.textContent)
    ).toEqual(['OutgoingDraft4']);
  });

  it('selects a direction and status pair as the filter', async () => {
    const user = userEvent.setup();
    getWarehouseTransfersSummaryMock.mockResolvedValue({
      ok: true,
      data: { incoming: [{ status: 'REJECTED', count: 1 }], outgoing: [] },
    });

    setup();

    const [rejected] = await getSummaryButtons();
    expect(rejected).toHaveAttribute('aria-pressed', 'false');

    await user.click(rejected);

    expect(onFilterChange).toHaveBeenCalledExactlyOnceWith({
      direction: 'incoming',
      status: 'REJECTED',
    });
  });

  it('clears the filter when the selected pair is clicked again', async () => {
    const user = userEvent.setup();
    getWarehouseTransfersSummaryMock.mockResolvedValue({
      ok: true,
      data: { incoming: [], outgoing: [{ status: 'DRAFT', count: 2 }] },
    });

    setup({ filter: { direction: 'outgoing', status: 'DRAFT' } });

    const [draft] = await getSummaryButtons();
    expect(draft).toHaveAttribute('aria-pressed', 'true');

    await user.click(draft);

    expect(onFilterChange).toHaveBeenCalledExactlyOnceWith(undefined);
  });

  it('renders nothing when every count is zero', async () => {
    getWarehouseTransfersSummaryMock.mockResolvedValue({
      ok: true,
      data: { incoming: [{ status: 'IN_TRANSIT', count: 0 }], outgoing: [] },
    });

    const { queryClient } = setup();

    await vi.waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(
      screen.queryByRole('region', { name: 'Transfers summary' })
    ).not.toBeInTheDocument();
  });
});
