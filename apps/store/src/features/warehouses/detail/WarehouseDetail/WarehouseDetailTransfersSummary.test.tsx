import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
    getWarehouseTransfersSummaryMock.mockReturnValue(new Promise(() => {}));

    setup();

    await waitFor(() =>
      expect(getWarehouseTransfersSummaryMock).toHaveBeenCalledWith('1', [
        'DRAFT',
        'IN_TRANSIT',
        'REJECTED',
      ])
    );
  });

  it('groups direction counts by status and disables empty pairs', async () => {
    getWarehouseTransfersSummaryMock.mockResolvedValue({
      ok: true,
      data: {
        incoming: [
          { status: 'DRAFT', count: 5 },
          { status: 'IN_TRANSIT', count: 1 },
        ],
        outgoing: [
          { status: 'DRAFT', count: 3 },
          { status: 'REJECTED', count: 0 },
        ],
      },
    });

    setup();

    expect(
      (await getSummaryButtons()).map((button) =>
        button.getAttribute('aria-label')
      )
    ).toEqual([
      'Incoming · Draft: 5',
      'Outgoing · Draft: 3',
      'Incoming · In transit: 1',
      'Outgoing · In transit: 0',
      'Incoming · Returning: 0',
      'Outgoing · Returning: 0',
    ]);
    expect(screen.getByText('8 transfers')).toBeVisible();
    expect(screen.getByText('1 transfer')).toBeVisible();
    expect(screen.getByText('Returning')).toBeVisible();
    expect(screen.getByText('0 transfers')).toBeVisible();
    expect(
      within(
        screen.getByRole('region', { name: 'Transfers summary' })
      ).queryByRole('heading')
    ).not.toBeInTheDocument();
    for (const button of await getSummaryButtons()) {
      if (button.getAttribute('aria-label')?.endsWith(': 0')) {
        expect(button).toBeDisabled();
      } else {
        expect(button).toBeEnabled();
      }
    }
  });

  it('ignores a direction missing from the response', async () => {
    getWarehouseTransfersSummaryMock.mockResolvedValue({
      ok: true,
      data: {
        outgoing: [{ status: 'DRAFT', count: 4 }],
      },
    });

    setup();

    expect(
      (await getSummaryButtons()).map((button) =>
        button.getAttribute('aria-label')
      )
    ).toEqual([
      'Incoming · Draft: 0',
      'Outgoing · Draft: 4',
      'Incoming · In transit: 0',
      'Outgoing · In transit: 0',
      'Incoming · Returning: 0',
      'Outgoing · Returning: 0',
    ]);
  });

  it('selects a direction and status pair as the filter', async () => {
    const user = userEvent.setup();
    getWarehouseTransfersSummaryMock.mockResolvedValue({
      ok: true,
      data: { incoming: [{ status: 'REJECTED', count: 1 }], outgoing: [] },
    });

    setup();

    const rejected = await screen.findByRole('button', {
      name: 'Outgoing · Returning: 1',
    });
    expect(rejected).toHaveAttribute('aria-pressed', 'false');

    await user.click(rejected);

    expect(onFilterChange).toHaveBeenCalledExactlyOnceWith({
      direction: 'incoming',
      status: 'REJECTED',
    });
  });

  it('shows returning transfers by where the goods move', async () => {
    getWarehouseTransfersSummaryMock.mockResolvedValue({
      ok: true,
      data: { incoming: [], outgoing: [{ status: 'REJECTED', count: 2 }] },
    });

    setup({ filter: { direction: 'outgoing', status: 'REJECTED' } });

    const returning = await screen.findByRole('button', {
      name: 'Incoming · Returning: 2',
    });
    expect(returning).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('button', { name: 'Outgoing · Returning: 0' })
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it('clears the filter when the selected pair is clicked again', async () => {
    const user = userEvent.setup();
    getWarehouseTransfersSummaryMock.mockResolvedValue({
      ok: true,
      data: { incoming: [], outgoing: [{ status: 'DRAFT', count: 2 }] },
    });

    setup({ filter: { direction: 'outgoing', status: 'DRAFT' } });

    const [, draft] = await getSummaryButtons();
    expect(draft).toHaveAttribute('aria-pressed', 'true');

    await user.click(draft);

    expect(onFilterChange).toHaveBeenCalledExactlyOnceWith(undefined);
  });

  it('keeps the selected status clearable when its count drops to zero', async () => {
    const user = userEvent.setup();
    getWarehouseTransfersSummaryMock.mockResolvedValue({
      ok: true,
      data: { incoming: [], outgoing: [] },
    });

    setup({ filter: { direction: 'incoming', status: 'DRAFT' } });

    const [draft] = await getSummaryButtons();
    await user.click(draft);

    expect(onFilterChange).toHaveBeenCalledExactlyOnceWith(undefined);
  });

  it('renders every status when all counts are zero', async () => {
    getWarehouseTransfersSummaryMock.mockResolvedValue({
      ok: true,
      data: { incoming: [], outgoing: [] },
    });

    setup();

    const buttons = await getSummaryButtons();
    expect(buttons).toHaveLength(6);
    buttons.forEach((button) => {
      expect(button).toBeDisabled();
    });
  });

  it('renders nothing when the summary fails to load', async () => {
    const summary =
      Promise.withResolvers<
        Awaited<ReturnType<typeof getWarehouseTransfersSummary>>
      >();
    getWarehouseTransfersSummaryMock.mockReturnValue(summary.promise);

    setup();
    await waitFor(() =>
      expect(getWarehouseTransfersSummaryMock).toHaveBeenCalledOnce()
    );

    await act(async () => {
      summary.resolve({
        ok: false,
        error: { status: 503, message: 'Unavailable' },
      });
    });

    expect(
      screen.queryByRole('region', { name: 'Transfers summary' })
    ).not.toBeInTheDocument();
  });
});
