import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { prepareFormHookTestSetup } from '@/test/prepareFormHookTestSetup';
import type { SurplusSubmitIntent } from '../../../shared/SurplusEditorForm';
import { submitUpdateSurplus } from '../utils/submitAction';
import { useUpdateSurplusForm } from './useUpdateSurplusForm';

vi.mock('../utils/submitAction', async () => ({
  ...(await vi.importActual<typeof import('../utils/submitAction')>(
    '../utils/submitAction'
  )),
  submitUpdateSurplus: vi.fn(),
}));

const submitUpdateSurplusMock = vi.mocked(submitUpdateSurplus);
const surplus: SurplusDetails = {
  comment: null,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-10-28T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-28T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouseTransfer: null,
  type: 'MANUAL',
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  status: SURPLUS_STATUS.DRAFT,
  surplusNumber: 'SUR-001',

  totalPrice: 0,
  version: 1,
  surplusEntries: [],
};

type TestHookProps = Parameters<typeof useUpdateSurplusForm>[0] & {
  intent: SurplusSubmitIntent;
  surplusNumber: string;
};

const useTestSurplusForm = ({
  intent,
  surplusNumber,
  ...args
}: TestHookProps) => {
  const { form, submit } = useUpdateSurplusForm(args);
  return {
    form: {
      handleSubmit: () => {
        form.setFieldValue('surplusNumber', surplusNumber);
        return submit(intent);
      },
    },
  };
};

const { setup } = prepareFormHookTestSetup<TestHookProps>({
  useFormHook: useTestSurplusForm,
  hookProps: {
    surplus,
    intent: 'draft',
    surplusNumber: 'SUR-002',
    onUpdated: vi.fn(),
    onVersionConflict: vi.fn(),
  },
});

describe('useUpdateSurplusForm', () => {
  beforeEach(() => {
    submitUpdateSurplusMock.mockReset();
  });

  it('saves a metadata-only draft and reports the saved surplus', async () => {
    const savedSurplus = { ...surplus, surplusNumber: 'SUR-002', version: 2 };
    submitUpdateSurplusMock.mockResolvedValue({
      ok: true,
      data: savedSurplus,
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        surplus,
        intent: 'draft',
        surplusNumber: 'SUR-002',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(hookProps.onUpdated).toHaveBeenCalledWith(savedSurplus)
    );
    expect(submitUpdateSurplusMock).toHaveBeenCalledWith({
      surplusId: surplus.id,
      expectedVersion: surplus.version,
      submitData: { surplusNumber: 'SUR-002' },
    });
  });

  it('rejects empty finalization and then allows saving the same form as a draft', async () => {
    const user = userEvent.setup();
    const { hookProps, renderResult } = setup({
      hookProps: {
        surplus,
        intent: 'complete',
        surplusNumber: 'SUR-002',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(
      await screen.findByText('Add at least one product before finalizing.')
    ).toBeVisible();
    expect(submitUpdateSurplusMock).not.toHaveBeenCalled();
    expect(hookProps.onUpdated).not.toHaveBeenCalled();

    const savedSurplus = { ...surplus, surplusNumber: 'SUR-002', version: 2 };
    submitUpdateSurplusMock.mockResolvedValue({ ok: true, data: savedSurplus });
    renderResult.rerender({ hookProps: { ...hookProps, intent: 'draft' } });
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() =>
      expect(hookProps.onUpdated).toHaveBeenCalledWith(savedSurplus)
    );
    expect(submitUpdateSurplusMock).toHaveBeenCalledExactlyOnceWith({
      surplusId: surplus.id,
      expectedVersion: surplus.version,
      submitData: { surplusNumber: 'SUR-002' },
    });
  });

  it('skips submission and reports no changes for an unchanged draft', async () => {
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        surplus,
        intent: 'draft',
        surplusNumber: ' SUR-001 ',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('No changes to save.')).toBeVisible();
    expect(submitUpdateSurplusMock).not.toHaveBeenCalled();
    expect(hookProps.onUpdated).not.toHaveBeenCalled();
  });

  it('shows a submit error without reporting success', async () => {
    submitUpdateSurplusMock.mockResolvedValue({
      ok: false,
      error: { status: 500, message: 'Could not save the surplus.' },
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        surplus,
        intent: 'draft',
        surplusNumber: 'SUR-002',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(
      await screen.findByText('Could not save the surplus.')
    ).toBeVisible();
    expect(hookProps.onUpdated).not.toHaveBeenCalled();
    expect(hookProps.onVersionConflict).not.toHaveBeenCalled();
  });

  it('skips onVersionConflict for non-version 409 domain errors like INVENTORY_SURPLUS_NUMBER_ALREADY_EXISTS', async () => {
    submitUpdateSurplusMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Surplus with this number already exists.',
        code: 'INVENTORY_SURPLUS_NUMBER_ALREADY_EXISTS',
      },
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        surplus,
        intent: 'draft',
        surplusNumber: 'SUR-002',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() => expect(submitUpdateSurplusMock).toHaveBeenCalled());
    expect(hookProps.onVersionConflict).not.toHaveBeenCalled();
    expect(hookProps.onUpdated).not.toHaveBeenCalled();
  });

  it('calls onVersionConflict for version 409 conflicts', async () => {
    submitUpdateSurplusMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Surplus was modified by another user.',
        code: 'OPTIMISTIC_LOCK_CONFLICT',
      },
    });
    const user = userEvent.setup();
    const { hookProps } = setup({
      hookProps: {
        surplus,
        intent: 'draft',
        surplusNumber: 'SUR-002',
        onUpdated: vi.fn(),
        onVersionConflict: vi.fn(),
      },
    });

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    await waitFor(() => expect(hookProps.onVersionConflict).toHaveBeenCalled());
    expect(hookProps.onUpdated).not.toHaveBeenCalled();
  });
});
