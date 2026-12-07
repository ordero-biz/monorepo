import { act, screen, waitFor, within } from '@testing-library/react';
import { getWarehouseTransfersSummary } from '@/lib/client/api/warehouses';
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

const { setup } = prepareStoreSetup<WarehouseDetailTransfersSummaryProps>({
  component: WarehouseDetailTransfersSummary,
  props: { warehouseId: '1' },
});

describe('WarehouseDetailTransfersSummary', () => {
  beforeEach(() => {
    getWarehouseTransfersSummaryMock.mockReset();
  });

  it('requests only the statuses that need attention', async () => {
    getWarehouseTransfersSummaryMock.mockReturnValue(new Promise(() => {}));

    setup();

    await waitFor(() =>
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

    const summary = await screen.findByRole('region', {
      name: 'Transfers summary',
    });
    const terms = within(summary)
      .getAllByRole('term')
      .map((term) => term.textContent);
    const counts = within(summary)
      .getAllByRole('definition')
      .map((definition) => definition.textContent);

    expect(terms).toEqual([
      'Incoming In transit',
      'Incoming Rejected',
      'Incoming Draft',
      'Outgoing Draft',
    ]);
    expect(counts).toEqual(['2', '1', '5', '3']);
    expect(within(summary).queryByRole('heading')).not.toBeInTheDocument();
  });

  it('ignores a direction missing from the response', async () => {
    getWarehouseTransfersSummaryMock.mockResolvedValue({
      ok: true,
      data: {
        outgoing: [{ status: 'DRAFT', count: 4 }],
      },
    });

    setup();

    const summary = await screen.findByRole('region', {
      name: 'Transfers summary',
    });

    expect(
      within(summary)
        .getAllByRole('definition')
        .map((definition) => definition.textContent)
    ).toEqual(['4']);
  });

  it('renders nothing when every count is zero', async () => {
    let resolveSummary!: (
      value: Awaited<ReturnType<typeof getWarehouseTransfersSummary>>
    ) => void;
    getWarehouseTransfersSummaryMock.mockReturnValue(
      new Promise((resolve) => {
        resolveSummary = resolve;
      })
    );

    setup();
    await waitFor(() =>
      expect(getWarehouseTransfersSummaryMock).toHaveBeenCalledOnce()
    );

    await act(async () => {
      resolveSummary({
        ok: true,
        data: { incoming: [{ status: 'IN_TRANSIT', count: 0 }], outgoing: [] },
      });
    });

    expect(
      screen.queryByRole('region', { name: 'Transfers summary' })
    ).not.toBeInTheDocument();
  });

  it('renders nothing when the summary request fails', async () => {
    let resolveSummary!: (
      value: Awaited<ReturnType<typeof getWarehouseTransfersSummary>>
    ) => void;
    getWarehouseTransfersSummaryMock.mockReturnValue(
      new Promise((resolve) => {
        resolveSummary = resolve;
      })
    );

    setup();
    await waitFor(() =>
      expect(getWarehouseTransfersSummaryMock).toHaveBeenCalledOnce()
    );

    await act(async () => {
      resolveSummary({
        ok: false,
        error: { status: 503, message: 'Summary unavailable.' },
      });
    });

    expect(
      screen.queryByRole('region', { name: 'Transfers summary' })
    ).not.toBeInTheDocument();
  });
});
