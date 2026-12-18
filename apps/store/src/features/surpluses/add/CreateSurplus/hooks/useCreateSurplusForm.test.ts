import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { prepareFormHookTestSetup } from '@/test/prepareFormHookTestSetup';
import {
  getSurplusFormDefaults,
  type SurplusFormValues,
  type SurplusSubmitIntent,
} from '../../../shared/SurplusEditorForm';
import { submitCreateSurplus } from '../utils/submitAction';
import { useCreateSurplusForm } from './useCreateSurplusForm';

vi.mock('../utils/submitAction', async () => ({
  ...(await vi.importActual<typeof import('../utils/submitAction')>(
    '../utils/submitAction'
  )),
  submitCreateSurplus: vi.fn(),
}));

const submitCreateSurplusMock = vi.mocked(submitCreateSurplus);
const surplus: SurplusDetails = {
  comment: null,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-10-28T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-28T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  warehouseTransfer: null,
  type: 'MANUAL',
  status: SURPLUS_STATUS.DRAFT,
  surplusNumber: 'SUR-001',

  totalPrice: 28,
  version: 1,
  surplusEntries: [
    {
      comment: null,

      id: 17,
      productVariant: {
        sku: '',
        barcode: '',
        id: 11,
        name: 'Rice',
      },
      unitOfMeasurement: { id: 2, name: 'Bag', status: 'ACTIVE' },
      quantity: 1,
      unitCost: 28,
    },
  ],
};

type TestHookProps = Parameters<typeof useCreateSurplusForm>[0] & {
  intent: SurplusSubmitIntent;
  values: SurplusFormValues;
};

const useTestCreateSurplusForm = ({
  intent,
  values,
  ...args
}: TestHookProps) => {
  const { form, submit } = useCreateSurplusForm(args);
  return {
    form: {
      handleSubmit: () => {
        form.setFieldValue('warehouse', values.warehouse);
        form.setFieldValue('surplusNumber', values.surplusNumber);
        form.setFieldValue('comment', values.comment);
        form.setFieldValue('surplusEntries', values.surplusEntries);
        return submit(intent);
      },
    },
  };
};

const { setup } = prepareFormHookTestSetup<TestHookProps>({
  useFormHook: useTestCreateSurplusForm,
  hookProps: {
    onCreated: vi.fn(),
    intent: 'draft',
    values: getSurplusFormDefaults(surplus),
  },
});

describe('useCreateSurplusForm', () => {
  beforeEach(() => {
    submitCreateSurplusMock.mockReset();
  });

  it.each([
    ['draft', SURPLUS_STATUS.DRAFT, 'Surplus draft created.'],
    [
      'complete',
      SURPLUS_STATUS.COMPLETED,
      'Surplus completed. It can no longer be edited.',
    ],
  ] as const)('creates a surplus with %s intent and reports the result', async (intent, status, message) => {
    const savedSurplus = { ...surplus, status };
    submitCreateSurplusMock.mockResolvedValue({
      ok: true,
      data: savedSurplus,
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        onCreated: vi.fn(),
        intent,
        values: {
          ...getSurplusFormDefaults(surplus),
          surplusNumber: ' SUR-001 ',
          comment: '   ',
        },
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(hookProps.onCreated).toHaveBeenCalledWith(savedSurplus)
    );
    expect(submitCreateSurplusMock).toHaveBeenCalledWith({
      warehouseId: 4,
      surplusNumber: 'SUR-001',
      surplusEntries: [
        {
          productVariantId: 11,
          unitOfMeasurementId: 2,
          quantity: 1,
          unitCost: 28,
        },
      ],
      status,
    });
    expect(await screen.findByText(message)).toBeVisible();
  });

  it.each([
    { surplusEntries: [] },
    { surplusEntries: getSurplusFormDefaults().surplusEntries },
  ])('rejects completion without populated entries (%j)', async ({
    surplusEntries,
  }) => {
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        onCreated: vi.fn(),
        intent: 'complete',
        values: { ...getSurplusFormDefaults(surplus), surplusEntries },
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(
      await screen.findByText('Add at least one product before completing.')
    ).toBeVisible();
    expect(submitCreateSurplusMock).not.toHaveBeenCalled();
    expect(hookProps.onCreated).not.toHaveBeenCalled();
  });

  it('does not report creation when the submit action fails', async () => {
    submitCreateSurplusMock.mockResolvedValue({
      ok: false,
      error: { status: 500, message: 'Could not save the surplus.' },
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        onCreated: vi.fn(),
        intent: 'draft',
        values: getSurplusFormDefaults(surplus),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(
      await screen.findByText('Could not save the surplus.')
    ).toBeVisible();
    expect(hookProps.onCreated).not.toHaveBeenCalled();
  });
});
