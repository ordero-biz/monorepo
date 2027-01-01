import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SUPPLY_STATUS } from '@/lib/domain/supplies/constants';
import type { SupplyDetails } from '@/lib/domain/supplies/types';
import { prepareFormHookTestSetup } from '@/test/prepareFormHookTestSetup';
import type { SupplySubmitIntent } from '../../../shared/SupplyEditorForm';
import { submitUpdateSupply } from '../utils/submitAction';
import { useUpdateSupplyForm } from './useUpdateSupplyForm';

vi.mock('../utils/submitAction', async () => ({
  ...(await vi.importActual<typeof import('../utils/submitAction')>(
    '../utils/submitAction'
  )),
  submitUpdateSupply: vi.fn(),
}));

const submitUpdateSupplyMock = vi.mocked(submitUpdateSupply);
const supply: SupplyDetails = {
  comment: null,
  completedAt: null,
  completedBy: null,
  supplierInvoiceNumber: null,
  createdAt: '2026-10-28T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-28T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  supplier: { id: 3, name: 'Global Foods', status: 'ACTIVE' },
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  status: SUPPLY_STATUS.DRAFT,
  supplyNumber: 'SUP-001',

  totalPrice: 0,
  version: 1,
  supplyEntries: [],
};

type TestHookProps = Parameters<typeof useUpdateSupplyForm>[0] & {
  intent: SupplySubmitIntent;
  supplyNumber: string;
};

const useTestSupplyForm = ({
  intent,
  supplyNumber,
  ...args
}: TestHookProps) => {
  const { form, submit } = useUpdateSupplyForm(args);
  return {
    form: {
      handleSubmit: () => {
        form.setFieldValue('supplyNumber', supplyNumber);
        return submit(intent);
      },
    },
  };
};

const { setup } = prepareFormHookTestSetup<TestHookProps>({
  useFormHook: useTestSupplyForm,
  hookProps: {
    supply,
    intent: 'draft',
    supplyNumber: 'SUP-002',
    onUpdated: vi.fn(),
    onVersionConflict: vi.fn(),
  },
});

describe('useUpdateSupplyForm', () => {
  beforeEach(() => {
    submitUpdateSupplyMock.mockReset();
  });

  it('saves a metadata-only draft and reports the saved supply', async () => {
    const savedSupply = { ...supply, supplyNumber: 'SUP-002', version: 2 };
    submitUpdateSupplyMock.mockResolvedValue({
      ok: true,
      data: savedSupply,
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        supply,
        intent: 'draft',
        supplyNumber: 'SUP-002',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(hookProps.onUpdated).toHaveBeenCalledWith(savedSupply)
    );
    expect(submitUpdateSupplyMock).toHaveBeenCalledWith({
      supplyId: supply.id,
      expectedVersion: supply.version,
      submitData: { supplyNumber: 'SUP-002' },
    });
  });

  it('rejects empty finalization and then allows saving the same form as a draft', async () => {
    const user = userEvent.setup();
    const { hookProps, renderResult } = setup({
      hookProps: {
        supply,
        intent: 'finalize',
        supplyNumber: 'SUP-002',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(
      await screen.findByText('Add at least one product before finalizing.')
    ).toBeVisible();
    expect(submitUpdateSupplyMock).not.toHaveBeenCalled();
    expect(hookProps.onUpdated).not.toHaveBeenCalled();

    const savedSupply = { ...supply, supplyNumber: 'SUP-002', version: 2 };
    submitUpdateSupplyMock.mockResolvedValue({ ok: true, data: savedSupply });
    renderResult.rerender({ hookProps: { ...hookProps, intent: 'draft' } });
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(hookProps.onUpdated).toHaveBeenCalledWith(savedSupply)
    );
    expect(submitUpdateSupplyMock).toHaveBeenCalledExactlyOnceWith({
      supplyId: supply.id,
      expectedVersion: supply.version,
      submitData: { supplyNumber: 'SUP-002' },
    });
  });

  it('skips submission and reports no changes for an unchanged draft', async () => {
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        supply,
        intent: 'draft',
        supplyNumber: ' SUP-001 ',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('No changes to save.')).toBeVisible();
    expect(submitUpdateSupplyMock).not.toHaveBeenCalled();
    expect(hookProps.onUpdated).not.toHaveBeenCalled();
  });

  it('shows a submit error without reporting success', async () => {
    submitUpdateSupplyMock.mockResolvedValue({
      ok: false,
      error: { status: 500, message: 'Could not save the supply.' },
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        supply,
        intent: 'draft',
        supplyNumber: 'SUP-002',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('Could not save the supply.')).toBeVisible();
    expect(hookProps.onUpdated).not.toHaveBeenCalled();
  });

  it('skips onVersionConflict for non-version 409 domain errors like SUPPLY_NUMBER_ALREADY_EXISTS', async () => {
    submitUpdateSupplyMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Supply with this number already exists.',
        code: 'SUPPLY_NUMBER_ALREADY_EXISTS',
      },
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        supply,
        intent: 'draft',
        supplyNumber: 'SUP-002',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() => expect(submitUpdateSupplyMock).toHaveBeenCalled());
    expect(hookProps.onVersionConflict).not.toHaveBeenCalled();
    expect(hookProps.onUpdated).not.toHaveBeenCalled();
  });

  it('calls onVersionConflict for version 409 conflicts', async () => {
    submitUpdateSupplyMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Supply was modified by another user.',
        code: 'OPTIMISTIC_LOCK_CONFLICT',
      },
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        supply,
        intent: 'draft',
        supplyNumber: 'SUP-002',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() => expect(hookProps.onVersionConflict).toHaveBeenCalled());
    expect(hookProps.onUpdated).not.toHaveBeenCalled();
  });
});
