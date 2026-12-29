import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { prepareFormHookTestSetup } from '@/test/prepareFormHookTestSetup';
import {
  getLossFormDefaults,
  type LossFormValues,
  type LossSubmitIntent,
} from '../../../shared/LossEditorForm';
import { submitCreateLoss } from '../utils/submitAction';
import { useCreateLossForm } from './useCreateLossForm';

vi.mock('../utils/submitAction', async () => ({
  ...(await vi.importActual<typeof import('../utils/submitAction')>(
    '../utils/submitAction'
  )),
  submitCreateLoss: vi.fn(),
}));

const submitCreateLossMock = vi.mocked(submitCreateLoss);
const loss: LossDetails = {
  comment: null,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-12-05T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-05T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  status: LOSS_STATUS.DRAFT,
  lossNumber: 'LOS-001',
  warehouseTransfer: null,
  type: 'MANUAL',

  totalPrice: 0,
  version: 0,
  lossEntries: [
    {
      comment: null,

      id: 17,
      productVariant: {
        sku: '',
        barcode: '',
        id: 11,
        name: 'Rice',
      },
      unitOfMeasurement: { id: 2, name: 'Bag', symbol: null, status: 'ACTIVE' },
      quantity: 1,
      totalPrice: 0,
    },
  ],
};

type TestHookProps = Parameters<typeof useCreateLossForm>[0] & {
  intent: LossSubmitIntent;
  values: LossFormValues;
};

const useTestCreateLossForm = ({ intent, values, ...args }: TestHookProps) => {
  const { form, submit } = useCreateLossForm(args);
  return {
    form: {
      handleSubmit: () => {
        form.setFieldValue('warehouse', values.warehouse);
        form.setFieldValue('lossNumber', values.lossNumber);
        form.setFieldValue('comment', values.comment);
        form.setFieldValue('lossEntries', values.lossEntries);
        return submit(intent);
      },
    },
  };
};

const { setup } = prepareFormHookTestSetup<TestHookProps>({
  useFormHook: useTestCreateLossForm,
  hookProps: {
    onCreated: vi.fn(),
    intent: 'draft',
    values: getLossFormDefaults(loss),
  },
});

describe('useCreateLossForm', () => {
  beforeEach(() => {
    submitCreateLossMock.mockReset();
  });

  it.each([
    ['draft', LOSS_STATUS.DRAFT, 'Loss draft created.'],
    [
      'complete',
      LOSS_STATUS.COMPLETED,
      'Loss completed. It can no longer be edited.',
    ],
  ] as const)('creates a loss with %s intent and reports the result', async (intent, status, message) => {
    const savedLoss = { ...loss, status };
    submitCreateLossMock.mockResolvedValue({ ok: true, data: savedLoss });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        onCreated: vi.fn(),
        intent,
        values: {
          ...getLossFormDefaults(loss),
          lossNumber: ' LOS-001 ',
          comment: '   ',
        },
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(hookProps.onCreated).toHaveBeenCalledWith(savedLoss)
    );
    expect(submitCreateLossMock).toHaveBeenCalledWith({
      warehouseId: 4,
      lossNumber: 'LOS-001',
      lossEntries: [
        { productVariantId: 11, unitOfMeasurementId: 2, quantity: 1 },
      ],
      status,
    });
    expect(await screen.findByText(message)).toBeVisible();
  });

  it.each([
    { lossEntries: [] },
    { lossEntries: getLossFormDefaults().lossEntries },
  ])('rejects completion without populated entries (%j)', async ({
    lossEntries,
  }) => {
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        onCreated: vi.fn(),
        intent: 'complete',
        values: { ...getLossFormDefaults(loss), lossEntries },
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(
      await screen.findByText('Add at least one product before completing.')
    ).toBeVisible();
    expect(submitCreateLossMock).not.toHaveBeenCalled();
    expect(hookProps.onCreated).not.toHaveBeenCalled();
  });

  it('does not report creation when the submit action fails', async () => {
    submitCreateLossMock.mockResolvedValue({
      ok: false,
      error: { status: 500, message: 'Could not save the loss.' },
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        onCreated: vi.fn(),
        intent: 'draft',
        values: getLossFormDefaults(loss),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('Could not save the loss.')).toBeVisible();
    expect(hookProps.onCreated).not.toHaveBeenCalled();
  });
});
