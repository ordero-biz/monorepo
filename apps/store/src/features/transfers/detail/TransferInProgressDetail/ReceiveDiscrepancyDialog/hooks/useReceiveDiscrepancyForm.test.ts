import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type {
  TransferEntry,
  TransferSurplusPreview,
} from '@/lib/domain/transfers/types';
import { prepareFormHookTestSetup } from '@/test/prepareFormHookTestSetup';
import type { ReceiveDiscrepancies } from '../../types';
import { useReceiveDiscrepancyForm } from './useReceiveDiscrepancyForm';

const createEntry = (id: number, quantity: number): TransferEntry => ({
  id,
  productVariant: { id, name: `Product ${id}`, sku: '', barcode: '' },
  unitOfMeasurement: {
    id: 4,
    name: 'Bag',
    symbol: 'bag',
    status: 'ACTIVE',
    comment: null,
  },
  quantity,
  availableQuantity: null,
  receivedQuantity: null,
  comment: null,
});

const discrepancies: ReceiveDiscrepancies = {
  surpluses: [
    { entry: createEntry(1, 60), receivedQuantity: 65, difference: 5 },
    { entry: createEntry(2, 10), receivedQuantity: 12, difference: 2 },
  ],
  losses: [{ entry: createEntry(3, 5), receivedQuantity: 4, difference: -1 }],
};

const surplusPreviews: TransferSurplusPreview[] = [
  { transferEntryId: 2, surplusQuantity: 2, suggestedUnitCost: 0 },
  { transferEntryId: 1, surplusQuantity: 5, suggestedUnitCost: 1.5 },
];

const shortagesOnly: ReceiveDiscrepancies = { ...discrepancies, surpluses: [] };

type TestHookProps = Parameters<typeof useReceiveDiscrepancyForm>[0] & {
  surplusUnitCosts: readonly (number | undefined)[];
};

const useTestReceiveDiscrepancyForm = ({
  surplusUnitCosts,
  ...args
}: TestHookProps) => {
  const { form } = useReceiveDiscrepancyForm(args);
  return {
    form: {
      handleSubmit: () => {
        surplusUnitCosts.forEach((surplusUnitCost, index) => {
          form.setFieldValue(
            `surpluses[${index}].surplusUnitCost`,
            surplusUnitCost
          );
        });
        return form.handleSubmit();
      },
    },
  };
};

const { setup } = prepareFormHookTestSetup<TestHookProps>({
  useFormHook: useTestReceiveDiscrepancyForm,
  hookProps: {
    discrepancies,
    surplusPreviews: undefined,
    surplusUnitCosts: [1.5, 0],
    onConfirm: vi.fn(),
  },
});

describe('useReceiveDiscrepancyForm', () => {
  it('confirms with a unit cost for every surplus entry', async () => {
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        discrepancies,
        surplusPreviews: undefined,
        surplusUnitCosts: [1.5, 0],
        onConfirm: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(hookProps.onConfirm).toHaveBeenCalledExactlyOnceWith([
        { entryId: 1, surplusUnitCost: 1.5 },
        { entryId: 2, surplusUnitCost: 0 },
      ])
    );
  });

  it('confirms with the suggested unit costs when they are not changed', async () => {
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        discrepancies,
        surplusPreviews,
        surplusUnitCosts: [],
        onConfirm: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(hookProps.onConfirm).toHaveBeenCalledExactlyOnceWith([
        { entryId: 1, surplusUnitCost: 1.5 },
        { entryId: 2, surplusUnitCost: 0 },
      ])
    );
  });

  it('confirms with no unit costs when there are only shortages', async () => {
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        discrepancies: shortagesOnly,
        surplusPreviews: undefined,
        surplusUnitCosts: [],
        onConfirm: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(hookProps.onConfirm).toHaveBeenCalledExactlyOnceWith([])
    );
  });
});
