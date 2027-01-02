import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  acceptTransfer,
  previewTransferLosses,
  previewTransferSurpluses,
  receiveTransferReturn,
} from '@/lib/client/api/transfers';
import { getWarehouseDetailRoute } from '@/lib/client/routes';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import * as lossPreviewQuery from '@/lib/hooks/transfers/useTransferLossPreviewQuery';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { ReceiveDiscrepancyDialog } from './ReceiveDiscrepancyDialog';
import { TransferInProgressDetail } from './TransferInProgressDetail';

vi.mock('@/lib/client/api/transfers', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/transfers')>(
    '@/lib/client/api/transfers'
  )),
  acceptTransfer: vi.fn(),
  previewTransferLosses: vi.fn(),
  previewTransferSurpluses: vi.fn(),
  receiveTransferReturn: vi.fn(),
}));

const acceptTransferMock = vi.mocked(acceptTransfer);
const previewTransferLossesMock = vi.mocked(previewTransferLosses);
const previewTransferSurplusesMock = vi.mocked(previewTransferSurpluses);
const receiveTransferReturnMock = vi.mocked(receiveTransferReturn);

const transfer: TransferDetails = {
  id: 5,
  sourceWarehouse: {
    id: 1,
    name: 'Main Warehouse',
    status: WAREHOUSE_STATUS.ACTIVE,
  },
  destinationWarehouse: {
    id: 2,
    name: 'East Warehouse',
    status: WAREHOUSE_STATUS.ACTIVE,
  },
  transferNumber: 'Weekend restock',
  status: TRANSFER_STATUS.IN_TRANSIT,
  comment: 'Fragile items on top',
  dispatchedAt: '2026-10-30T09:00:00Z',
  dispatchedBy: 'owner@example.test',
  rejectedAt: null,
  rejectedBy: null,
  rejectionReason: null,
  rejectionComment: null,
  totalPrice: 423.6,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-10-29T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-30T09:00:00Z',
  updatedBy: 'owner@example.test',
  transferEntries: [
    {
      id: 17,
      productVariant: {
        id: 11,
        name: 'Jasmine Rice 5kg',
        sku: 'GR-1042',
        barcode: '4820019200014',
      },
      unitOfMeasurement: {
        id: 4,
        name: 'Bag',
        symbol: 'bag',
        status: 'ACTIVE',
        comment: null,
      },
      quantity: 1200,
      availableQuantity: null,
      receivedQuantity: null,
      comment: 'Keep dry',
    },
    {
      id: 18,
      productVariant: {
        id: 12,
        name: 'Rice sample',
        sku: 'GR-1043',
        barcode: '4820019200021',
      },
      unitOfMeasurement: {
        id: 5,
        name: 'Box',
        symbol: null,
        status: 'ACTIVE',
        comment: null,
      },
      quantity: 5,
      availableQuantity: null,
      receivedQuantity: null,
      comment: null,
    },
  ],
  version: 2,
};

const matchAllSentQuantities = async (
  user: ReturnType<typeof userEvent.setup>
) => {
  for (const name of ['Jasmine Rice 5kg', 'Rice sample']) {
    await user.click(
      screen.getByRole('button', { name: `Match sent quantity for ${name}` })
    );
  }
};

const { setup } = prepareStoreSetup({
  component: TransferInProgressDetail,
  props: { transfer, onReceived: vi.fn(), onRejected: vi.fn() },
});

it('recovers an unmounted surplus price and confirms all prices with both tables virtualized', async ({
  onTestFinished,
}) => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
  // JSDOM does not lay out the scroll viewport or run its animations.
  const height = vi
    .spyOn(Element.prototype, 'clientHeight', 'get')
    .mockReturnValue(400);
  const rowHeight = vi
    .spyOn(HTMLTableRowElement.prototype, 'offsetHeight', 'get')
    .mockReturnValue(77);
  const animations = Object.getOwnPropertyDescriptor(
    Element.prototype,
    'getAnimations'
  );
  Object.defineProperty(Element.prototype, 'getAnimations', {
    configurable: true,
    value: () => [],
  });
  onTestFinished(() => {
    if (animations)
      Object.defineProperty(Element.prototype, 'getAnimations', animations);
    else Reflect.deleteProperty(Element.prototype, 'getAnimations');
    rowHeight.mockRestore();
    height.mockRestore();
    vi.unstubAllGlobals();
  });
  const makeRows = (difference: number, start: number) =>
    Array.from({ length: 100 }, (_, index) => {
      const id = start + index;
      const item = transfer.transferEntries[1];
      return {
        entry: {
          ...item,
          id,
          productVariant: { ...item.productVariant, id, name: `Item ${id}` },
        },
        receivedQuantity: item.quantity + difference,
        difference,
      };
    });
  const useLossPreview = vi.spyOn(
    lossPreviewQuery,
    'useTransferLossPreviewQuery'
  );
  onTestFinished(() => {
    useLossPreview.mockRestore();
  });
  const surpluses = makeRows(1, 1);
  const losses = makeRows(-1, 101);
  previewTransferLossesMock.mockResolvedValueOnce({ ok: true, data: [] });
  previewTransferSurplusesMock.mockResolvedValueOnce({
    ok: true,
    data: surpluses.map(({ entry }) => ({
      transferEntryId: entry.id,
      surplusQuantity: 1,
      suggestedUnitCost: entry.id === 50 ? null : 4,
    })),
  });
  const onConfirm = vi.fn();
  const dialog = prepareStoreSetup({
    component: ReceiveDiscrepancyDialog,
    props: {
      open: true,
      disabled: false,
      transferId: transfer.id,
      description: 'Review prices',
      discrepancies: { surpluses, losses },
      onConfirm,
      onOpenChange: vi.fn(),
    },
  });
  const user = userEvent.setup();
  dialog.setup();
  const first = await screen.findByLabelText('Unit price for Item 1');
  expect(first).toHaveValue('4');
  expect(
    screen.queryByLabelText('Unit price for Item 50')
  ).not.toBeInTheDocument();
  expect(screen.getByText('Item 200')).toBeInTheDocument();
  expect(screen.queryByText('Item 150')).not.toBeInTheDocument();
  // Pinning the focused price changes the virtual range without changing either preview.
  useLossPreview.mockClear();
  await user.click(first);
  expect(first).toHaveFocus();
  expect(useLossPreview).not.toHaveBeenCalled();
  const confirm = screen.getByRole('button', {
    name: 'Receive and create act',
  });
  await user.click(confirm);
  expect(onConfirm).not.toHaveBeenCalled();
  const invalid = await screen.findByLabelText('Unit price for Item 50');
  await waitFor(() => expect(invalid).toHaveFocus());
  await user.type(invalid, '0');
  await user.click(first);
  await waitFor(() => expect(invalid).not.toBeInTheDocument());
  await user.click(confirm);
  await waitFor(() =>
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith(
      surpluses.map(({ entry }) => ({
        entryId: entry.id,
        surplusUnitCost: entry.id === 50 ? 0 : 4,
      }))
    )
  );
});

describe.each([
  { status: TRANSFER_STATUS.IN_TRANSIT, action: 'Receive' },
  { status: TRANSFER_STATUS.REJECTED, action: 'Receive return' },
])('$action background refresh', ({ status, action }) => {
  const initial = { ...transfer, status };
  const [rice, sample] = transfer.transferEntries;
  const quantity = (name: string) =>
    screen.getByLabelText(`Received quantity of ${name}`);

  it('refreshes untouched prices but keeps all reviewed suggestions after blur without editing', async () => {
    const preview = (price: number | null) => ({
      ok: true as const,
      data: [
        {
          transferEntryId: rice.id,
          surplusQuantity: 2,
          suggestedUnitCost: price,
        },
        {
          transferEntryId: sample.id,
          surplusQuantity: 3,
          suggestedUnitCost: price === null ? null : price + 4,
        },
      ],
    });
    previewTransferSurplusesMock
      .mockResolvedValueOnce(preview(1))
      .mockResolvedValueOnce(preview(0))
      .mockResolvedValueOnce(preview(null));
    const user = userEvent.setup();
    const { queryClient } = setup({ transfer: initial });
    await user.type(quantity('Jasmine Rice 5kg'), '1202');
    await user.type(quantity('Rice sample'), '8');
    await user.click(screen.getByRole('button', { name: action }));
    const dialog = within(await screen.findByRole('dialog'));
    const first = await dialog.findByLabelText(
      'Unit price for Jasmine Rice 5kg'
    );
    const second = dialog.getByLabelText('Unit price for Rice sample');
    expect(first).toHaveValue('1');
    await queryClient.refetchQueries({ type: 'active' });
    await waitFor(() => expect(first).toHaveValue('0'));
    expect(second).toHaveValue('4');
    await user.click(first);
    await user.tab();
    expect(first).not.toHaveFocus();
    await queryClient.refetchQueries({ type: 'active' });
    await dialog.findByText(/set the price for the extra units/);
    expect(first).toHaveValue('0');
    expect(second).toHaveValue('4');
    expect(dialog.getByText('$12.00')).toBeVisible();
  });

  it('recovers missing prices by row and keeps a corrected zero price', async () => {
    previewTransferSurplusesMock.mockResolvedValueOnce({ ok: true, data: [] });
    const user = userEvent.setup();
    setup({ transfer: initial });
    await user.type(quantity('Jasmine Rice 5kg'), '1202');
    await user.type(quantity('Rice sample'), '8');
    await user.click(screen.getByRole('button', { name: action }));
    const dialog = within(await screen.findByRole('dialog'));
    const first = await dialog.findByLabelText(
      'Unit price for Jasmine Rice 5kg'
    );
    const second = dialog.getByLabelText('Unit price for Rice sample');
    const submit = dialog.getByRole('button', {
      name: 'Receive and create act',
    });
    await user.type(second, '4');
    await user.clear(second);
    expect(second).not.toHaveAttribute('aria-invalid', 'true');
    await user.tab();
    expect(second).toHaveAccessibleDescription('Unit price is required');
    expect(first).not.toHaveAttribute('aria-invalid', 'true');

    await user.click(submit);
    await waitFor(() => expect(first).toHaveFocus());
    expect(
      dialog.getByText('2 prices need attention. First error in row 1.')
    ).toBeVisible();
    await user.type(first, '0');
    expect(first).not.toHaveAttribute('aria-invalid', 'true');
    expect(second).toHaveAttribute('aria-invalid', 'true');
    await user.click(
      dialog.getByRole('button', { name: 'Go to first price error' })
    );
    await waitFor(() => expect(second).toHaveFocus());
    await user.click(submit);
    await waitFor(() => expect(second).toHaveFocus());
    await user.type(second, '3');
    expect(
      dialog.queryByRole('button', { name: 'Go to first price error' })
    ).not.toBeInTheDocument();
    expect(first).toHaveValue('0');
    expect(dialog.getByText('$0.00')).toBeVisible();
    expect(dialog.getByText('$9.00')).toBeVisible();
    expect(acceptTransferMock).not.toHaveBeenCalled();
    expect(receiveTransferReturnMock).not.toHaveBeenCalled();
  });

  it('keeps counts and edits with their products after a reorder', async () => {
    const user = userEvent.setup();
    const { renderResult } = setup({ transfer: initial });
    await user.type(quantity('Jasmine Rice 5kg'), '0');
    await user.type(quantity('Rice sample'), '3');
    renderResult.rerender({
      transfer: { ...initial, transferEntries: [sample, rice] },
    });
    expect(quantity('Rice sample')).toHaveValue('3');
    expect(quantity('Jasmine Rice 5kg')).toHaveValue('0');
    await user.clear(quantity('Rice sample'));
    await user.type(quantity('Rice sample'), '5');
    expect(quantity('Rice sample')).toHaveValue('5');
    await user.click(
      screen.getByLabelText('Match sent quantity for Jasmine Rice 5kg')
    );
    expect(
      screen.getByRole('button', { name: 'Match all sent' })
    ).toBeDisabled();
    await user.click(screen.getByRole('button', { name: action }));
    expect(await screen.findByRole('dialog')).toBeVisible();
    renderResult.rerender({
      transfer: { ...initial, transferEntries: [rice, sample] },
    });
    expect(screen.getByRole('dialog')).toBeVisible();
    renderResult.rerender({
      transfer: {
        ...initial,
        transferEntries: [rice, { ...sample, quantity: 6 }],
      },
    });
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    );
    expect(quantity('Rice sample')).toHaveValue('5');
  });

  it('keeps added and replaced products free of earlier submission errors', async () => {
    const user = userEvent.setup();
    const { renderResult } = setup({
      transfer: { ...initial, transferEntries: [rice] },
    });
    const receive = screen.getByRole('button', { name: action });
    await user.click(receive);
    await waitFor(() => expect(quantity('Jasmine Rice 5kg')).toHaveFocus());

    renderResult.rerender({
      transfer: {
        ...initial,
        transferEntries: [
          { ...sample, id: rice.id },
          { ...rice, id: 99 },
        ],
      },
    });
    const required = 'Received quantity is required';
    expect(screen.queryAllByText(required)).toHaveLength(0);
    expect(
      screen.queryByRole('button', { name: 'Go to first product error' })
    ).not.toBeInTheDocument();

    await user.click(receive);
    await waitFor(() => expect(quantity('Rice sample')).toHaveFocus());
    expect(quantity('Rice sample')).toHaveAccessibleDescription(required);
    expect(quantity('Jasmine Rice 5kg')).toHaveAccessibleDescription(required);
  });

  it('requires a fresh count for a replacement and drops removed errors', async () => {
    const user = userEvent.setup();
    const { renderResult } = setup({ transfer: initial });
    await user.click(screen.getByRole('button', { name: 'Match all sent' }));
    renderResult.rerender({
      transfer: { ...initial, transferEntries: [{ ...sample, id: 99 }, rice] },
    });
    expect(quantity('Rice sample')).toHaveValue('');
    await user.click(screen.getByRole('button', { name: action }));
    await waitFor(() => expect(quantity('Rice sample')).toHaveFocus());
    renderResult.rerender({
      transfer: { ...initial, transferEntries: [rice] },
    });
    expect(
      screen.queryByRole('button', { name: 'Go to first product error' })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: action }));
    expect(await screen.findByRole('dialog')).toBeVisible();
  });
});

describe('TransferInProgressDetail', () => {
  beforeEach(() => {
    acceptTransferMock.mockReset();
    previewTransferLossesMock.mockReset();
    previewTransferSurplusesMock.mockReset();
    previewTransferSurplusesMock.mockResolvedValue({ ok: true, data: [] });
    previewTransferLossesMock.mockResolvedValue({
      ok: true,
      data: [
        {
          transferEntryId: 18,
          totalLoss: 24,
          lossAllocations: [
            { missingQuantity: 2, unitCost: 12, totalLoss: 24, origin: null },
          ],
        },
      ],
    });
  });

  it('displays the transfer route, audit details and every entry with received quantities', () => {
    setup();

    expect(screen.getByRole('note')).toHaveTextContent(
      'In transit. Stock has been deducted from Main Warehouse and is locked until received at East Warehouse.'
    );
    expect(
      screen.getByRole('heading', { name: 'Transfer route & details' })
    ).toBeVisible();
    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      [
        'Transfer value · at cost',
        'From warehouse',
        'To warehouse',
        'Created',
        'Dispatched',
        'Comment',
      ]
    );
    expect(
      screen.getAllByRole('definition').map((item) => item.textContent)
    ).toEqual([
      '$423.60',
      'Main Warehouse',
      'East Warehouse',
      'Oct 29, 2026, 10:00 AM · owner@example.test',
      'Oct 30, 2026, 9:00 AM · owner@example.test',
      'Fragile items on top',
    ]);
    expect(
      screen.getByRole('link', { name: 'Main Warehouse' })
    ).toHaveAttribute('href', getWarehouseDetailRoute(1));
    expect(
      screen.getByRole('link', { name: 'East Warehouse' })
    ).toHaveAttribute('href', getWarehouseDetailRoute(2));
    expect(screen.getByText('2 SKUs')).toBeVisible();
    expect(screen.getByText('Awaiting receipt')).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'Transfer entries' })
    ).toBeVisible();
    expect(screen.getByText('2')).toBeVisible();

    const table = screen.getByRole('table', { name: 'Transfer entries' });
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    const rice = within(table).getByRole('row', { name: /Jasmine Rice 5kg/ });
    const productCell = within(
      within(rice).getByRole('cell', { name: /Jasmine Rice 5kg/ })
    );
    expect(productCell.getByText('Jasmine Rice 5kg')).toBeVisible();
    expect(productCell.getByText('GR-1042')).toBeVisible();
    expect(productCell.getByRole('button', { name: 'Copy SKU' })).toBeVisible();
    expect(within(rice).getByText('4820019200014')).toBeVisible();
    expect(
      within(rice).getByRole('button', { name: 'Copy barcode' })
    ).toBeVisible();
    expect(within(rice).getByText('Bag (bag)')).toBeVisible();
    expect(within(rice).getByText('1,200')).toBeVisible();
    expect(
      within(rice).getByRole('textbox', {
        name: 'Received quantity of Jasmine Rice 5kg',
      })
    ).toHaveValue('');
    expect(
      within(rice).getByRole('button', {
        name: 'Match sent quantity for Jasmine Rice 5kg',
      })
    ).toBeEnabled();
    expect(within(rice).getByText('-')).toBeVisible();
    expect(within(rice).getByText('Keep dry')).toBeVisible();
    const sample = within(table).getByRole('row', { name: /Rice sample/ });
    expect(within(sample).getByText('GR-1043')).toBeVisible();
    expect(
      within(sample).getByRole('button', { name: 'Copy SKU' })
    ).toBeVisible();
    expect(within(sample).getByText('4820019200021')).toBeVisible();
    expect(
      within(sample).getByRole('button', { name: 'Copy barcode' })
    ).toBeVisible();
    expect(within(sample).getByText('Box')).toBeVisible();
    expect(
      within(sample).getByRole('textbox', {
        name: 'Received quantity of Rice sample',
      })
    ).toHaveValue('');
    expect(within(sample).getByText('-')).toBeVisible();
    expect(
      within(table).queryByRole('row', { name: /Total/ })
    ).not.toBeInTheDocument();

    expect(screen.getAllByRole('textbox')).toHaveLength(2);
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Save draft|Transfer/ })
    ).not.toBeInTheDocument();

    const actions = screen.getByRole('complementary', {
      name: 'Transfer receive actions',
    });
    expect(within(actions).getAllByRole('button')).toHaveLength(3);
    expect(
      within(actions).getByRole('button', { name: 'Reject' })
    ).toBeEnabled();
    expect(
      within(actions).getByRole('button', { name: 'Match all sent' })
    ).toBeEnabled();
    expect(
      within(actions).getByRole('button', { name: 'Receive' })
    ).toBeEnabled();
  });

  it('shows the difference for each entry as received quantities change', async () => {
    const user = userEvent.setup();
    setup();

    const table = screen.getByRole('table', { name: 'Transfer entries' });
    const rice = within(table).getByRole('row', { name: /Jasmine Rice 5kg/ });
    const sample = within(table).getByRole('row', { name: /Rice sample/ });

    const riceInput = within(rice).getByRole('textbox', {
      name: 'Received quantity of Jasmine Rice 5kg',
    });
    await user.clear(riceInput);
    expect(within(rice).getByText('-')).toBeVisible();
    await user.type(riceInput, '1205.5');
    expect(within(rice).getByText('+5.5')).toBeVisible();

    const sampleInput = within(sample).getByRole('textbox', {
      name: 'Received quantity of Rice sample',
    });
    const matchSampleButton = within(sample).getByRole('button', {
      name: 'Match sent quantity for Rice sample',
    });
    await user.clear(sampleInput);
    await user.type(sampleInput, '3');
    expect(within(sample).getByText('-2')).toBeVisible();
    expect(matchSampleButton).toBeEnabled();

    await user.click(matchSampleButton);
    expect(sampleInput).toHaveValue('5');
    expect(within(sample).getByText('0')).toBeVisible();
    expect(matchSampleButton).toBeDisabled();
  });

  it('moves to the first missing count and clears remaining errors in one bulk action', async () => {
    const user = userEvent.setup();
    setup();
    const first = screen.getByLabelText(
      'Received quantity of Jasmine Rice 5kg'
    );
    const second = screen.getByLabelText('Received quantity of Rice sample');
    const all = screen.getByRole('button', { name: 'Match all sent' });
    await user.click(screen.getByRole('button', { name: 'Receive' }));
    await waitFor(() => expect(first).toHaveFocus());
    expect(second).toHaveAccessibleDescription('Received quantity is required');
    await user.type(first, '0');
    expect(first).not.toHaveAttribute('aria-invalid', 'true');
    await user.click(
      screen.getByRole('button', { name: 'Go to first product error' })
    );
    await waitFor(() => expect(second).toHaveFocus());
    await user.click(all);
    expect(all).toBeDisabled();
    expect(second).toHaveValue('5');
    expect(
      screen.queryByText('Received quantity is required')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Go to first product error' })
    ).not.toBeInTheDocument();
    expect(acceptTransferMock).not.toHaveBeenCalled();
  });

  it('requires a received quantity and clears the error once corrected', async () => {
    const user = userEvent.setup();
    setup();

    const table = screen.getByRole('table', { name: 'Transfer entries' });
    const sample = within(table).getByRole('row', { name: /Rice sample/ });
    const input = within(sample).getByRole('textbox', {
      name: 'Received quantity of Rice sample',
    });
    await user.type(input, '1');
    await user.clear(input);
    expect(
      screen.queryByText('Received quantity is required')
    ).not.toBeInTheDocument();

    await user.tab();
    expect(
      await screen.findByText('Received quantity is required')
    ).toBeVisible();

    await user.type(input, '0');
    expect(
      screen.queryByText('Received quantity is required')
    ).not.toBeInTheDocument();
    expect(within(sample).getByText('-5')).toBeVisible();
  });

  it('opens the differences on Receive and accepts the transfer with surplus unit costs', async () => {
    const receivedTransfer = {
      ...transfer,
      status: TRANSFER_STATUS.COMPLETED,
      version: 3,
    };
    acceptTransferMock.mockResolvedValue({ ok: true, data: receivedTransfer });
    const user = userEvent.setup();
    const { onReceived } = setup({ onReceived: vi.fn() });

    const riceInput = screen.getByRole('textbox', {
      name: 'Received quantity of Jasmine Rice 5kg',
    });
    const sampleInput = screen.getByRole('textbox', {
      name: 'Received quantity of Rice sample',
    });
    await user.clear(riceInput);
    await user.type(riceInput, '1205');
    await user.clear(sampleInput);
    await user.type(sampleInput, '3');
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    const dialog = await screen.findByRole('dialog', {
      name: 'Received quantities differ from what was sent',
    });
    expect(within(dialog).getByText('Surplus · 1 item')).toBeVisible();
    expect(within(dialog).getByText('Shortage · 1 item')).toBeVisible();
    const surplus = within(dialog).getByRole('table', { name: 'Surplus' });
    const rice = within(surplus).getByRole('row', { name: /Jasmine Rice 5kg/ });
    const productCell = within(within(rice).getAllByRole('cell')[0]);
    expect(productCell.getByText('Jasmine Rice 5kg')).toBeVisible();
    expect(productCell.getByText('GR-1042')).toBeVisible();
    expect(
      within(rice)
        .getAllByRole('cell')
        .slice(1, 4)
        .map((cell) => cell.textContent)
    ).toEqual(['1,200', '1,205', '+5']);
    const shortage = within(dialog).getByRole('table', { name: 'Shortage' });
    const sample = within(shortage).getByRole('row', { name: /Rice sample/ });
    await waitFor(() =>
      expect(
        within(sample)
          .getAllByRole('cell')
          .slice(1)
          .map((cell) => cell.textContent)
      ).toEqual(['5', '3', '-2', '$12.00', '$24.00'])
    );
    expect(previewTransferLossesMock).toHaveBeenCalledExactlyOnceWith({
      transferId: 5,
      entries: [
        { transferEntryId: 18, dispatchedQuantity: 5, receivedQuantity: 3 },
      ],
    });
    expect(within(dialog).getAllByRole('textbox')).toHaveLength(1);
    expect(within(rice).getByText('$0.00')).toBeVisible();

    await user.click(
      within(dialog).getByRole('button', { name: 'Receive and create act' })
    );
    expect(
      await within(dialog).findByText('Unit price is required')
    ).toBeVisible();
    expect(acceptTransferMock).not.toHaveBeenCalled();

    await user.type(
      within(rice).getByRole('textbox', {
        name: 'Unit price for Jasmine Rice 5kg',
      }),
      '1.85'
    );
    expect(
      within(dialog).queryByText('Unit price is required')
    ).not.toBeInTheDocument();
    expect(within(rice).getByText('$9.25')).toBeVisible();

    await user.click(
      within(dialog).getByRole('button', { name: 'Receive and create act' })
    );

    await waitFor(() =>
      expect(onReceived).toHaveBeenCalledWith(receivedTransfer)
    );
    expect(acceptTransferMock).toHaveBeenCalledExactlyOnceWith({
      transferId: 5,
      transferEntries: [
        {
          transferEntryId: 17,
          sentQuantity: 1200,
          receivedQuantity: 1205,
          surplusUnitCost: 1.85,
        },
        { transferEntryId: 18, sentQuantity: 5, receivedQuantity: 3 },
      ],
    });
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', {
          name: 'Received quantities differ from what was sent',
        })
      ).not.toBeInTheDocument()
    );
  });

  it.each([
    {
      name: 'breaks the unit price down when missing units have different costs',
      result: {
        ok: true as const,
        data: [
          {
            transferEntryId: 18,
            totalLoss: 46,
            lossAllocations: [
              { missingQuantity: 1, unitCost: 10, totalLoss: 10, origin: null },
              { missingQuantity: 3, unitCost: 12, totalLoss: 36, origin: null },
            ],
          },
        ],
      },
      expected: ['1 × $10.003 × $12.00', '$46.00'],
    },
    {
      name: 'keeps receiving available when the loss preview fails',
      result: {
        ok: false as const,
        error: { status: 500, message: 'Could not preview losses.' },
      },
      expected: ['-', '-'],
    },
  ])('$name', async ({ result, expected }) => {
    previewTransferLossesMock.mockResolvedValue(result);
    const user = userEvent.setup();
    setup();

    await user.click(
      screen.getByRole('button', {
        name: 'Match sent quantity for Jasmine Rice 5kg',
      })
    );
    await user.type(
      screen.getByRole('textbox', {
        name: 'Received quantity of Rice sample',
      }),
      '1'
    );
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    const shortage = await screen.findByRole('table', { name: 'Shortage' });
    const sample = within(shortage).getByRole('row', { name: /Rice sample/ });
    await waitFor(() =>
      expect(
        within(sample)
          .getAllByRole('cell')
          .slice(4)
          .map((cell) => cell.textContent)
      ).toEqual(expected)
    );
    expect(
      screen.getByRole('button', { name: 'Receive and create act' })
    ).toBeEnabled();
  });

  it('fills in the suggested surplus price and lets the receiver change it', async () => {
    const receivedTransfer = {
      ...transfer,
      status: TRANSFER_STATUS.COMPLETED,
      version: 3,
    };
    acceptTransferMock.mockResolvedValue({ ok: true, data: receivedTransfer });
    let resolvePreview: (
      result: Awaited<ReturnType<typeof previewTransferSurpluses>>
    ) => void = () => undefined;
    previewTransferSurplusesMock.mockReturnValue(
      new Promise((resolve) => {
        resolvePreview = resolve;
      })
    );
    const user = userEvent.setup();
    const { onReceived } = setup({ onReceived: vi.fn() });

    await user.type(
      screen.getByRole('textbox', {
        name: 'Received quantity of Jasmine Rice 5kg',
      }),
      '1202'
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Received quantity of Rice sample' }),
      '8'
    );
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    const dialog = await screen.findByRole('dialog', {
      name: 'Received quantities differ from what was sent',
    });
    const confirmButton = within(dialog).getByRole('button', {
      name: 'Receive and create act',
    });
    expect(confirmButton).toBeDisabled();
    expect(within(dialog).queryByRole('textbox')).not.toBeInTheDocument();
    expect(previewTransferSurplusesMock).toHaveBeenCalledExactlyOnceWith({
      transferId: 5,
      entries: [
        {
          transferEntryId: 17,
          dispatchedQuantity: 1200,
          receivedQuantity: 1202,
        },
        { transferEntryId: 18, dispatchedQuantity: 5, receivedQuantity: 8 },
      ],
    });

    resolvePreview({
      ok: true,
      data: [
        { transferEntryId: 17, surplusQuantity: 2, suggestedUnitCost: 1.5 },
        { transferEntryId: 18, surplusQuantity: 3, suggestedUnitCost: 4 },
      ],
    });

    const riceInput = await within(dialog).findByRole('textbox', {
      name: 'Unit price for Jasmine Rice 5kg',
    });
    expect(riceInput).toHaveValue('1.5');
    expect(within(dialog).getByText('$3.00')).toBeVisible();
    expect(within(dialog).getByText('$12.00')).toBeVisible();
    expect(within(dialog).getByText(/check the suggested price/)).toBeVisible();
    expect(confirmButton).toBeEnabled();

    await user.clear(riceInput);
    await user.type(riceInput, '2');
    await user.click(confirmButton);

    await waitFor(() =>
      expect(onReceived).toHaveBeenCalledWith(receivedTransfer)
    );
    expect(acceptTransferMock).toHaveBeenCalledExactlyOnceWith({
      transferId: 5,
      transferEntries: [
        {
          transferEntryId: 17,
          sentQuantity: 1200,
          receivedQuantity: 1202,
          surplusUnitCost: 2,
        },
        {
          transferEntryId: 18,
          sentQuantity: 5,
          receivedQuantity: 8,
          surplusUnitCost: 4,
        },
      ],
    });
  });

  it.each([
    {
      name: 'has no price',
      result: {
        ok: true as const,
        data: [
          { transferEntryId: 18, surplusQuantity: 1, suggestedUnitCost: null },
        ],
      },
    },
    {
      name: 'fails',
      result: {
        ok: false as const,
        error: { status: 500, message: 'Could not preview surpluses.' },
      },
    },
  ])('asks for a surplus price when the suggestion $name', async ({
    result,
  }) => {
    previewTransferSurplusesMock.mockResolvedValue(result);
    const user = userEvent.setup();
    setup();

    await user.click(
      screen.getByRole('button', {
        name: 'Match sent quantity for Jasmine Rice 5kg',
      })
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Received quantity of Rice sample' }),
      '6'
    );
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    expect(
      await screen.findByRole('textbox', { name: 'Unit price for Rice sample' })
    ).toHaveValue('');
    expect(screen.getByText(/set the price for the extra units/)).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Receive and create act' })
    ).toBeEnabled();
  });

  it('waits for suggested surplus prices when retrying a failed preview', async () => {
    let resolveRetry: (
      value: Awaited<ReturnType<typeof previewTransferSurpluses>>
    ) => void = () => {};
    previewTransferSurplusesMock
      .mockResolvedValueOnce({
        ok: false,
        error: { status: 500, message: 'Could not preview surpluses.' },
      })
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveRetry = resolve;
          })
      );
    const user = userEvent.setup();
    setup();

    await user.click(
      screen.getByRole('button', {
        name: 'Match sent quantity for Jasmine Rice 5kg',
      })
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Received quantity of Rice sample' }),
      '6'
    );
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    expect(
      await screen.findByRole('textbox', { name: 'Unit price for Rice sample' })
    ).toHaveValue('');

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    const retryDialog = await screen.findByRole('dialog', {
      name: 'Received quantities differ from what was sent',
    });
    const confirmButton = within(retryDialog).getByRole('button', {
      name: 'Receive and create act',
    });
    expect(confirmButton).toBeDisabled();
    expect(within(retryDialog).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(retryDialog).getByRole('status')).toHaveTextContent(
      'Loading suggested prices'
    );

    resolveRetry({
      ok: true,
      data: [{ transferEntryId: 18, surplusQuantity: 1, suggestedUnitCost: 4 }],
    });

    expect(
      await within(retryDialog).findByRole('textbox', {
        name: 'Unit price for Rice sample',
      })
    ).toHaveValue('4');
    expect(confirmButton).toBeEnabled();
    expect(within(retryDialog).getByRole('status')).toHaveTextContent('');
  });

  it('shows loading placeholders when retrying a failed loss preview', async () => {
    let resolveRetry: (
      value: Awaited<ReturnType<typeof previewTransferLosses>>
    ) => void = () => {};
    previewTransferLossesMock
      .mockResolvedValueOnce({
        ok: false,
        error: { status: 500, message: 'Could not preview losses.' },
      })
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveRetry = resolve;
          })
      );
    const user = userEvent.setup();
    setup();

    await user.click(
      screen.getByRole('button', {
        name: 'Match sent quantity for Jasmine Rice 5kg',
      })
    );
    await user.type(
      screen.getByRole('textbox', {
        name: 'Received quantity of Rice sample',
      }),
      '1'
    );
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    const firstShortage = await screen.findByRole('table', {
      name: 'Shortage',
    });
    const firstRow = within(firstShortage).getByRole('row', {
      name: /Rice sample/,
    });
    await waitFor(() =>
      expect(
        within(firstRow)
          .getAllByRole('cell')
          .slice(4)
          .map((cell) => cell.textContent)
      ).toEqual(['-', '-'])
    );

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    const retryDialog = await screen.findByRole('dialog', {
      name: 'Received quantities differ from what was sent',
    });
    const retryShortage = within(retryDialog).getByRole('table', {
      name: 'Shortage',
    });
    const retryRow = within(retryShortage).getByRole('row', {
      name: /Rice sample/,
    });
    expect(within(retryDialog).getByRole('status')).toHaveTextContent(
      'Loading shortage prices'
    );
    expect(
      within(retryRow)
        .getAllByRole('cell')
        .slice(4)
        .map((cell) => cell.textContent)
    ).toEqual(['', '']);

    resolveRetry({
      ok: true,
      data: [
        {
          transferEntryId: 18,
          totalLoss: 48,
          lossAllocations: [
            { missingQuantity: 4, unitCost: 12, totalLoss: 48, origin: null },
          ],
        },
      ],
    });

    await waitFor(() =>
      expect(
        within(retryRow)
          .getAllByRole('cell')
          .slice(4)
          .map((cell) => cell.textContent)
      ).toEqual(['$12.00', '$48.00'])
    );
    expect(within(retryDialog).getByRole('status')).toHaveTextContent('');
  });

  it('cancels the differences and shows fresh ones after quantities change', async () => {
    const user = userEvent.setup();
    setup();

    const sampleInput = screen.getByRole('textbox', {
      name: 'Received quantity of Rice sample',
    });
    await user.click(
      screen.getByRole('button', {
        name: 'Match sent quantity for Jasmine Rice 5kg',
      })
    );
    await user.clear(sampleInput);
    await user.type(sampleInput, '6');
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    let dialog = await screen.findByRole('dialog', {
      name: 'Received quantities differ from what was sent',
    });
    await user.type(
      within(dialog).getByRole('textbox', {
        name: 'Unit price for Rice sample',
      }),
      '2'
    );
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    );
    expect(acceptTransferMock).not.toHaveBeenCalled();

    await user.clear(sampleInput);
    await user.type(sampleInput, '8');
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    dialog = await screen.findByRole('dialog', {
      name: 'Received quantities differ from what was sent',
    });
    expect(within(dialog).getByText('+3')).toBeVisible();
    expect(previewTransferLossesMock).not.toHaveBeenCalled();
    expect(
      within(dialog).getByRole('textbox', {
        name: 'Unit price for Rice sample',
      })
    ).toHaveValue('');
  });

  it.each([
    { name: 'Surplus', missing: 'Shortage', received: '6' },
    { name: 'Shortage', missing: 'Surplus', received: '4' },
  ])('shows only the $name list when there is nothing else', async ({
    name,
    missing,
    received,
  }) => {
    const user = userEvent.setup();
    setup();

    await user.click(
      screen.getByRole('button', {
        name: 'Match sent quantity for Jasmine Rice 5kg',
      })
    );
    const input = screen.getByRole('textbox', {
      name: 'Received quantity of Rice sample',
    });
    await user.clear(input);
    await user.type(input, received);
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    expect(await screen.findByRole('table', { name })).toBeVisible();
    expect(
      screen.queryByRole('table', { name: missing })
    ).not.toBeInTheDocument();
  });

  it('does not open the differences with an invalid quantity', async () => {
    const user = userEvent.setup();
    setup();

    const receiveButton = screen.getByRole('button', { name: 'Receive' });
    await user.type(
      screen.getByRole('textbox', {
        name: 'Received quantity of Jasmine Rice 5kg',
      }),
      '1205'
    );
    await user.click(receiveButton);
    expect(
      await screen.findByText('Received quantity is required')
    ).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('displays empty entries and nullable values', () => {
    setup({
      transfer: {
        ...transfer,
        comment: null,
        dispatchedAt: null,
        dispatchedBy: null,
        totalPrice: null,
        transferEntries: [],
      },
    });

    expect(screen.getByText('No products in this transfer.')).toBeVisible();
    expect(screen.getByText('0 SKUs')).toBeVisible();
    expect(screen.getByText('0')).toBeVisible();
    expect(screen.getAllByText('-')).toHaveLength(3);
    expect(
      screen.queryByRole('row', { name: /Total/ })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Match all sent' })
    ).toBeDisabled();
  });

  it('shows singular SKU count and the dispatched date-time alone when the sender is unknown', () => {
    setup({
      transfer: {
        ...transfer,
        dispatchedBy: null,
        transferEntries: [transfer.transferEntries[0]],
      },
    });

    expect(screen.getByText('1 SKU')).toBeVisible();
    expect(screen.getByText('1')).toBeVisible();
    expect(screen.getByText('Oct 30, 2026, 9:00 AM')).toBeVisible();
  });

  it('starts received quantities empty and requires them before confirming', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Receive' }));

    expect(
      await screen.findAllByText('Received quantity is required')
    ).toHaveLength(2);
    expect(
      screen.queryByRole('dialog', { name: 'Receive transfer' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('dialog', {
        name: 'Received quantities differ from what was sent',
      })
    ).not.toBeInTheDocument();
    expect(acceptTransferMock).not.toHaveBeenCalled();
  });

  it('fills every received quantity when Match all sent is clicked without submitting', async () => {
    const user = userEvent.setup();
    setup();

    const matchAllButton = screen.getByRole('button', {
      name: 'Match all sent',
    });
    expect(matchAllButton).toBeEnabled();

    await user.click(matchAllButton);

    expect(
      screen.getByRole('textbox', {
        name: 'Received quantity of Jasmine Rice 5kg',
      })
    ).toHaveValue('1,200');
    expect(
      screen.getByRole('textbox', {
        name: 'Received quantity of Rice sample',
      })
    ).toHaveValue('5');
    expect(matchAllButton).toBeDisabled();
    expect(
      screen.queryByRole('dialog', { name: 'Receive transfer' })
    ).not.toBeInTheDocument();
    expect(acceptTransferMock).not.toHaveBeenCalled();
  });

  it('allows receiving after filling in required errors shown on submit', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Receive' }));
    expect(
      await screen.findAllByText('Received quantity is required')
    ).toHaveLength(2);

    await matchAllSentQuantities(user);
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    expect(
      await screen.findByRole('dialog', { name: 'Receive transfer' })
    ).toBeVisible();
  });
  it('asks to confirm finalizing before receiving a transfer with matching quantities', async () => {
    const user = userEvent.setup();
    const { onReceived } = setup({ onReceived: vi.fn() });

    await matchAllSentQuantities(user);
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    const dialog = await screen.findByRole('dialog', {
      name: 'Receive transfer',
    });
    expect(dialog).toHaveTextContent(
      'Are you sure you want to receive and finalize this transfer? The products will be added to East Warehouse stock.'
    );
    expect(dialog).toHaveTextContent(
      'This action cannot be undone. The transfer will no longer be editable.'
    );

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Receive transfer' })
      ).not.toBeInTheDocument()
    );
    expect(acceptTransferMock).not.toHaveBeenCalled();
    expect(onReceived).not.toHaveBeenCalled();
  });

  it('accepts the transfer with its sent and received quantities once confirmed', async () => {
    const receivedTransfer = {
      ...transfer,
      status: TRANSFER_STATUS.COMPLETED,
      version: 3,
    };
    acceptTransferMock.mockResolvedValue({ ok: true, data: receivedTransfer });
    const user = userEvent.setup();
    const { onReceived } = setup({ onReceived: vi.fn() });

    await matchAllSentQuantities(user);
    await user.click(screen.getByRole('button', { name: 'Receive' }));
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Receive transfer' })
      ).getByRole('button', { name: 'Receive transfer' })
    );

    await waitFor(() =>
      expect(onReceived).toHaveBeenCalledWith(receivedTransfer)
    );
    expect(acceptTransferMock).toHaveBeenCalledExactlyOnceWith({
      transferId: 5,
      transferEntries: [
        { transferEntryId: 17, sentQuantity: 1200, receivedQuantity: 1200 },
        { transferEntryId: 18, sentQuantity: 5, receivedQuantity: 5 },
      ],
    });
    expect(
      await screen.findByText(
        'Transfer received. Products were added to stock.'
      )
    ).toBeVisible();
  });

  it('shows the required error instead of confirming when a received quantity is empty', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(
      screen.getByRole('button', {
        name: 'Match sent quantity for Jasmine Rice 5kg',
      })
    );
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    expect(
      await screen.findByText('Received quantity is required')
    ).toBeVisible();
    expect(
      screen.queryByRole('dialog', { name: 'Receive transfer' })
    ).not.toBeInTheDocument();
  });
  it('keeps the differences dialog and entered prices open after a failed receive', async () => {
    acceptTransferMock.mockResolvedValue({
      ok: false,
      error: { status: 409, message: 'Transfer was already received.' },
    });
    const user = userEvent.setup();
    setup();

    const riceInput = screen.getByRole('textbox', {
      name: 'Received quantity of Jasmine Rice 5kg',
    });
    await user.clear(riceInput);
    await user.type(riceInput, '1201');
    await user.click(
      screen.getByRole('button', {
        name: 'Match sent quantity for Rice sample',
      })
    );
    await user.click(screen.getByRole('button', { name: 'Receive' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Received quantities differ from what was sent',
    });
    const priceInput = within(dialog).getByRole('textbox', {
      name: 'Unit price for Jasmine Rice 5kg',
    });
    await user.type(priceInput, '2');
    await user.click(
      within(dialog).getByRole('button', { name: 'Receive and create act' })
    );

    expect(
      await screen.findByText('Transfer was already received.')
    ).toBeVisible();
    expect(
      screen.getByRole('dialog', {
        name: 'Received quantities differ from what was sent',
      })
    ).toBeVisible();
    expect(
      within(dialog).getByRole('textbox', {
        name: 'Unit price for Jasmine Rice 5kg',
      })
    ).toHaveValue('2');
  });
});

describe('TransferInProgressDetail for a rejected transfer', () => {
  const rejectedTransfer: TransferDetails = {
    ...transfer,
    status: TRANSFER_STATUS.REJECTED,
    rejectedAt: '2026-11-01T10:05:00Z',
    rejectedBy: 'receiver@example.test',
    rejectionReason: 'Damaged products',
    version: 3,
  };

  beforeEach(() => {
    acceptTransferMock.mockReset();
    receiveTransferReturnMock.mockReset();
  });

  it('blocks an incomplete return and focuses the first uncounted product', async () => {
    const user = userEvent.setup();
    setup({ transfer: rejectedTransfer });
    await user.click(
      screen.getByRole('button', {
        name: 'Match sent quantity for Jasmine Rice 5kg',
      })
    );
    await user.click(screen.getByRole('button', { name: 'Receive return' }));
    const missing = screen.getByLabelText('Received quantity of Rice sample');
    await waitFor(() => expect(missing).toHaveFocus());
    expect(missing).toHaveAccessibleDescription(
      'Received quantity is required'
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(receiveTransferReturnMock).not.toHaveBeenCalled();
  });

  it('shows the rejection details and the route back to the source warehouse', () => {
    setup({ transfer: rejectedTransfer });

    expect(screen.getByRole('note')).toHaveTextContent(
      'Returning. This transfer was rejected at East Warehouse. Products were not added there and remain locked until received back at Main Warehouse.'
    );
    expect(screen.getByText('Awaiting return')).toBeVisible();
    expect(screen.queryByText('Awaiting receipt')).not.toBeInTheDocument();
    expect(
      screen
        .getAllByRole('definition')
        .slice(-4)
        .map((item) => item.textContent)
    ).toEqual([
      'Nov 1, 2026, 10:05 AM · receiver@example.test',
      'Fragile items on top',
      'Damaged products',
      '-',
    ]);
    expect(
      screen.queryByRole('button', { name: 'Reject' })
    ).not.toBeInTheDocument();
  });

  it('receives the products back after confirmation', async () => {
    const returnedTransfer = { ...rejectedTransfer, version: 4 };
    receiveTransferReturnMock.mockResolvedValue({
      ok: true,
      data: returnedTransfer,
    });
    const user = userEvent.setup();
    const { onReceived } = setup({
      transfer: rejectedTransfer,
      onReceived: vi.fn(),
    });

    await user.click(screen.getByRole('button', { name: 'Match all sent' }));
    await user.click(screen.getByRole('button', { name: 'Receive return' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Receive return of Weekend restock?',
    });
    expect(dialog).toHaveAccessibleDescription(
      "The received quantities (1,205 units) will be added back to Main Warehouse stock, and the transfer will be marked as Returned. This can't be undone."
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'Receive return' })
    );

    await waitFor(() =>
      expect(onReceived).toHaveBeenCalledWith(returnedTransfer)
    );
    expect(receiveTransferReturnMock).toHaveBeenCalledExactlyOnceWith({
      transferId: 5,
      transferEntries: [
        { transferEntryId: 17, sentQuantity: 1200, receivedQuantity: 1200 },
        { transferEntryId: 18, sentQuantity: 5, receivedQuantity: 5 },
      ],
    });
    expect(acceptTransferMock).not.toHaveBeenCalled();
    expect(
      await screen.findByText(
        'Return received. Products were added back to stock.'
      )
    ).toBeVisible();
  });

  it('names a single returned unit in the singular', async () => {
    const user = userEvent.setup();
    setup({
      transfer: {
        ...rejectedTransfer,
        transferEntries: [{ ...transfer.transferEntries[1], quantity: 1 }],
      },
    });

    await user.click(screen.getByRole('button', { name: 'Match all sent' }));
    await user.click(screen.getByRole('button', { name: 'Receive return' }));

    expect(await screen.findByText(/\(1 unit\)/)).toBeVisible();
  });

  it('reviews differences against the source warehouse with their prices', async () => {
    previewTransferLossesMock.mockResolvedValue({
      ok: true,
      data: [
        {
          transferEntryId: 18,
          totalLoss: 24,
          lossAllocations: [
            { missingQuantity: 2, unitCost: 12, totalLoss: 24, origin: null },
          ],
        },
      ],
    });
    const user = userEvent.setup();
    setup({ transfer: rejectedTransfer });

    await user.click(screen.getByRole('button', { name: 'Match all sent' }));
    const input = screen.getByRole('textbox', {
      name: 'Received quantity of Rice sample',
    });
    await user.clear(input);
    await user.type(input, '3');
    await user.click(screen.getByRole('button', { name: 'Receive return' }));

    expect(
      await screen.findByRole('dialog', {
        name: 'Received quantities differ from what was sent',
      })
    ).toHaveAccessibleDescription(
      'The products will be received back at Main Warehouse, and a discrepancy act will be created for the items below.'
    );
    expect(await screen.findByText('$24.00')).toBeVisible();
  });
});
