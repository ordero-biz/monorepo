import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { prepareFormHookTestSetup } from '@/test/prepareFormHookTestSetup';
import type { LossSubmitIntent } from '../../../shared/LossEditorForm';
import { submitUpdateLoss } from '../utils/submitAction';
import { useUpdateLossForm } from './useUpdateLossForm';

vi.mock('../utils/submitAction', async () => ({
  ...(await vi.importActual<typeof import('../utils/submitAction')>(
    '../utils/submitAction'
  )),
  submitUpdateLoss: vi.fn(),
}));

const submitUpdateLossMock = vi.mocked(submitUpdateLoss);
const loss: LossDetails = {
  comment: null,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-10-28T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-28T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  status: LOSS_STATUS.DRAFT,
  lossNumber: 'LOS-001',
  warehouseTransfer: null,
  type: 'MANUAL',

  totalPrice: 0,
  version: 1,
  lossEntries: [],
};

type TestHookProps = Parameters<typeof useUpdateLossForm>[0] & {
  intent: LossSubmitIntent;
  lossNumber: string;
};

const useTestLossForm = ({ intent, lossNumber, ...args }: TestHookProps) => {
  const { form, submit } = useUpdateLossForm(args);
  return {
    form: {
      handleSubmit: () => {
        form.setFieldValue('lossNumber', lossNumber);
        return submit(intent);
      },
    },
  };
};

const { setup } = prepareFormHookTestSetup<TestHookProps>({
  useFormHook: useTestLossForm,
  hookProps: {
    loss,
    intent: 'draft',
    lossNumber: 'LOS-002',
    onUpdated: vi.fn(),
    onVersionConflict: vi.fn(),
  },
});

describe('useUpdateLossForm', () => {
  beforeEach(() => {
    submitUpdateLossMock.mockReset();
  });

  it('saves a metadata-only draft and reports the saved loss', async () => {
    const savedLoss = { ...loss, lossNumber: 'LOS-002', version: 2 };
    submitUpdateLossMock.mockResolvedValue({
      ok: true,
      data: savedLoss,
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        loss,
        intent: 'draft',
        lossNumber: 'LOS-002',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(hookProps.onUpdated).toHaveBeenCalledWith(savedLoss)
    );
    expect(submitUpdateLossMock).toHaveBeenCalledWith({
      lossId: loss.id,
      expectedVersion: loss.version,
      submitData: { lossNumber: 'LOS-002' },
    });
  });

  it('rejects empty finalization and then allows saving the same form as a draft', async () => {
    const user = userEvent.setup();
    const { hookProps, renderResult } = setup({
      hookProps: {
        loss,
        intent: 'complete',
        lossNumber: 'LOS-002',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(
      await screen.findByText('Add at least one product before finalizing.')
    ).toBeVisible();
    expect(submitUpdateLossMock).not.toHaveBeenCalled();
    expect(hookProps.onUpdated).not.toHaveBeenCalled();

    const savedLoss = { ...loss, lossNumber: 'LOS-002', version: 2 };
    submitUpdateLossMock.mockResolvedValue({ ok: true, data: savedLoss });
    renderResult.rerender({ hookProps: { ...hookProps, intent: 'draft' } });
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(hookProps.onUpdated).toHaveBeenCalledWith(savedLoss)
    );
    expect(submitUpdateLossMock).toHaveBeenCalledExactlyOnceWith({
      lossId: loss.id,
      expectedVersion: loss.version,
      submitData: { lossNumber: 'LOS-002' },
    });
  });

  it('skips submission and reports no changes for an unchanged draft', async () => {
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        loss,
        intent: 'draft',
        lossNumber: ' LOS-001 ',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('No changes to save.')).toBeVisible();
    expect(submitUpdateLossMock).not.toHaveBeenCalled();
    expect(hookProps.onUpdated).not.toHaveBeenCalled();
  });

  it('shows a submit error without reporting success', async () => {
    submitUpdateLossMock.mockResolvedValue({
      ok: false,
      error: { status: 500, message: 'Could not save the loss.' },
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        loss,
        intent: 'draft',
        lossNumber: 'LOS-002',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('Could not save the loss.')).toBeVisible();
    expect(hookProps.onUpdated).not.toHaveBeenCalled();
    expect(hookProps.onVersionConflict).not.toHaveBeenCalled();
  });

  it.each([
    'DATA_INTEGRITY_VIOLATION',
    'INVENTORY_LOSS_NUMBER_ALREADY_EXISTS',
    'INVENTORY_LOSS_REQUIRES_ENTRIES',
  ])('skips onVersionConflict for non-version 409 domain error %s', async (code) => {
    submitUpdateLossMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Domain conflict.',
        code,
      },
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        loss,
        intent: 'draft',
        lossNumber: 'LOS-002',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() => expect(submitUpdateLossMock).toHaveBeenCalled());
    expect(hookProps.onVersionConflict).not.toHaveBeenCalled();
    expect(hookProps.onUpdated).not.toHaveBeenCalled();
  });

  it('notifies onVersionConflict when saving fails with a version 409 conflict', async () => {
    submitUpdateLossMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Loss was modified by another request.',
        code: 'OPTIMISTIC_LOCK_CONFLICT',
      },
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        loss,
        intent: 'draft',
        lossNumber: 'LOS-002',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(
      await screen.findByText('Loss was modified by another request.')
    ).toBeVisible();
    expect(hookProps.onUpdated).not.toHaveBeenCalled();
    expect(hookProps.onVersionConflict).toHaveBeenCalledOnce();
  });
});
