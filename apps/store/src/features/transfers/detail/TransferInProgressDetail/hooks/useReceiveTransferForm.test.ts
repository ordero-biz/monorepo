import { act, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { prepareFormHookTestSetup } from '@/test/prepareFormHookTestSetup';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import type {
  ReceiveSurplusUnitCost,
  ReceiveTransferSubmitIntent,
} from '../types';
import { submitReceiveTransfer } from '../utils/submitAction';
import { useReceiveTransferForm } from './useReceiveTransferForm';

vi.mock('../utils/submitAction', async () => ({
  ...(await vi.importActual<typeof import('../utils/submitAction')>(
    '../utils/submitAction'
  )),
  submitReceiveTransfer: vi.fn(),
}));

const submitReceiveTransferMock = vi.mocked(submitReceiveTransfer);

const unitOfMeasurement = {
  id: 4,
  name: 'Bag',
  symbol: 'bag',
  status: 'ACTIVE',
  comment: null,
} as const;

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
  comment: null,
  dispatchedAt: '2026-10-30T09:00:00Z',
  dispatchedBy: 'owner@example.test',
  rejectedAt: null,
  rejectedBy: null,
  rejectionReason: null,
  rejectionComment: null,
  totalPrice: null,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-10-29T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-30T09:00:00Z',
  updatedBy: 'owner@example.test',
  transferEntries: [
    {
      id: 17,
      productVariant: { id: 11, name: 'Rice', sku: 'GR-1', barcode: '' },
      unitOfMeasurement,
      quantity: 1200,
      availableQuantity: null,
      receivedQuantity: null,
      comment: null,
    },
    {
      id: 18,
      productVariant: { id: 12, name: 'Beans', sku: 'GR-2', barcode: '' },
      unitOfMeasurement,
      quantity: 5,
      availableQuantity: null,
      receivedQuantity: null,
      comment: null,
    },
  ],
  version: 2,
};

type TestHookProps = Parameters<typeof useReceiveTransferForm>[0] & {
  intent: ReceiveTransferSubmitIntent;
  receivedQuantities: readonly number[];
  surplusUnitCosts?: readonly ReceiveSurplusUnitCost[];
};

const useTestReceiveTransferForm = ({
  intent,
  receivedQuantities,
  surplusUnitCosts,
  ...args
}: TestHookProps) => {
  const { form, submit } = useReceiveTransferForm(args);
  return {
    form: {
      handleSubmit: () => {
        receivedQuantities.forEach((receivedQuantity, index) => {
          form.setFieldValue(
            `entries[${index}].receivedQuantity`,
            receivedQuantity
          );
        });
        return submit(
          intent,
          surplusUnitCosts ? [...surplusUnitCosts] : undefined
        );
      },
    },
  };
};

const { setup } = prepareFormHookTestSetup<TestHookProps>({
  useFormHook: useTestReceiveTransferForm,
  hookProps: {
    transfer,
    intent: 'review',
    receivedQuantities: [1200, 5],
    onConfirmRequired: vi.fn(),
    onDifferencesFound: vi.fn(),
    onReceived: vi.fn(),
  },
});

const acceptedEntries = [
  { transferEntryId: 17, sentQuantity: 1200, receivedQuantity: 1200 },
  { transferEntryId: 18, sentQuantity: 5, receivedQuantity: 5 },
];

describe('useReceiveTransferForm', () => {
  beforeEach(() => {
    submitReceiveTransferMock.mockReset();
  });

  it('starts every received quantity empty so every entry must be counted', () => {
    const { result } = renderHook(
      () =>
        useReceiveTransferForm({
          transfer,
          onConfirmRequired: vi.fn(),
          onDifferencesFound: vi.fn(),
          onReceived: vi.fn(),
        }),
      { wrapper: createTestQueryProvider(createTestQueryClient()) }
    );

    expect(result.current.form.state.values).toEqual({
      entries: [
        { clientId: '17', receivedQuantity: undefined },
        { clientId: '18', receivedQuantity: undefined },
      ],
    });
  });

  it('matches all sent quantities in a single array update', () => {
    const { result } = renderHook(
      () =>
        useReceiveTransferForm({
          transfer,
          onConfirmRequired: vi.fn(),
          onDifferencesFound: vi.fn(),
          onReceived: vi.fn(),
        }),
      { wrapper: createTestQueryProvider(createTestQueryClient()) }
    );

    const { form, matchAllSent } = result.current;
    let previous = form.state.values.entries;
    let updates = 0;
    const subscription = form.store.subscribe(() => {
      const entries = form.state.values.entries;
      if (entries === previous) return;
      previous = entries;
      updates++;
    });
    act(() => matchAllSent());
    subscription.unsubscribe();

    expect(updates).toBe(1);
    expect(form.state.values.entries).toEqual([
      { clientId: '17', receivedQuantity: 1200 },
      { clientId: '18', receivedQuantity: 5 },
    ]);
  });

  it('starts with no entries for an empty transfer', () => {
    const { result } = renderHook(
      () =>
        useReceiveTransferForm({
          transfer: { ...transfer, transferEntries: [] },
          onConfirmRequired: vi.fn(),
          onDifferencesFound: vi.fn(),
          onReceived: vi.fn(),
        }),
      { wrapper: createTestQueryProvider(createTestQueryClient()) }
    );

    expect(result.current.form.state.values).toEqual({ entries: [] });
  });

  it('asks for confirmation without accepting when every quantity matches', async () => {
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        transfer,
        intent: 'review',
        receivedQuantities: [1200, 5],
        onConfirmRequired: vi.fn(),
        onDifferencesFound: vi.fn(),
        onReceived: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() => expect(hookProps.onConfirmRequired).toHaveBeenCalled());
    expect(submitReceiveTransferMock).not.toHaveBeenCalled();
    expect(hookProps.onReceived).not.toHaveBeenCalled();
  });

  it('accepts the transfer with sent and received quantities and reports it', async () => {
    const receivedTransfer = {
      ...transfer,
      status: TRANSFER_STATUS.COMPLETED,
      version: 3,
    };
    submitReceiveTransferMock.mockResolvedValue({
      ok: true,
      data: receivedTransfer,
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        transfer,
        intent: 'receive',
        receivedQuantities: [1200, 5],
        onConfirmRequired: vi.fn(),
        onDifferencesFound: vi.fn(),
        onReceived: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(hookProps.onReceived).toHaveBeenCalledWith(receivedTransfer)
    );
    expect(submitReceiveTransferMock).toHaveBeenCalledExactlyOnceWith({
      transferId: 5,
      transferEntries: acceptedEntries,
    });
    expect(
      await screen.findByText(
        'Transfer received. Products were added to stock.'
      )
    ).toBeVisible();
    expect(hookProps.onConfirmRequired).not.toHaveBeenCalled();
  });

  it('shows the backend error, reports conflicts and keeps the transfer in transit when accepting fails', async () => {
    submitReceiveTransferMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Transfer was already received.',
      },
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        transfer,
        intent: 'receive',
        receivedQuantities: [1200, 5],
        onConfirmRequired: vi.fn(),
        onDifferencesFound: vi.fn(),
        onReceived: vi.fn(),
        onConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(
      await screen.findByText('Transfer was already received.')
    ).toBeVisible();
    expect(hookProps.onConflict).toHaveBeenCalledTimes(1);
    expect(hookProps.onReceived).not.toHaveBeenCalled();
  });

  it('binds transferEntries[i].receivedQuantity VALIDATION_ERROR onto the entries collection', async () => {
    submitReceiveTransferMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          'transferEntries[0].receivedQuantity': {
            code: 'RECEIVED_QUANTITY_INVALID',
          },
        },
      },
    });
    const { result } = renderHook(
      () =>
        useReceiveTransferForm({
          transfer,
          onConfirmRequired: vi.fn(),
          onDifferencesFound: vi.fn(),
          onReceived: vi.fn(),
        }),
      { wrapper: createTestQueryProvider(createTestQueryClient()) }
    );

    act(() => result.current.matchAllSent());
    await act(async () => {
      await result.current.submit('receive');
    });

    expect(
      result.current.form.getFieldMeta('entries')?.errorMap.onSubmit
    ).toEqual({
      cells: new Map([['17.receivedQuantity', 'This field needs attention.']]),
      rows: new Map(),
      collection: [],
    });
  });

  it('reports received differences instead of confirming or accepting', async () => {
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        transfer,
        intent: 'review',
        receivedQuantities: [1200, 4],
        onConfirmRequired: vi.fn(),
        onDifferencesFound: vi.fn(),
        onReceived: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(hookProps.onDifferencesFound).toHaveBeenCalledWith({
        entries: [
          { clientId: '17', receivedQuantity: 1200 },
          { clientId: '18', receivedQuantity: 4 },
        ],
      })
    );
    expect(hookProps.onConfirmRequired).not.toHaveBeenCalled();
    expect(submitReceiveTransferMock).not.toHaveBeenCalled();
  });

  it('accepts received differences with surplus unit costs', async () => {
    const receivedTransfer = {
      ...transfer,
      status: TRANSFER_STATUS.COMPLETED,
      version: 3,
    };
    submitReceiveTransferMock.mockResolvedValue({
      ok: true,
      data: receivedTransfer,
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        transfer,
        intent: 'receive',
        receivedQuantities: [1200, 7],
        surplusUnitCosts: [{ entryId: 18, surplusUnitCost: 3.2 }],
        onConfirmRequired: vi.fn(),
        onDifferencesFound: vi.fn(),
        onReceived: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(hookProps.onReceived).toHaveBeenCalledWith(receivedTransfer)
    );
    expect(submitReceiveTransferMock).toHaveBeenCalledExactlyOnceWith({
      transferId: 5,
      transferEntries: [
        { transferEntryId: 17, sentQuantity: 1200, receivedQuantity: 1200 },
        {
          transferEntryId: 18,
          sentQuantity: 5,
          receivedQuantity: 7,
          surplusUnitCost: 3.2,
        },
      ],
    });
    expect(hookProps.onDifferencesFound).not.toHaveBeenCalled();
  });
});
