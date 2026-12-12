import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { LossActions } from './LossActions';
import type { LossActionsProps } from './types';

const { setup } = prepareStoreSetup<LossActionsProps>({
  component: LossActions,
  props: {
    count: 1,
    selectedCount: 0,
    onClearSelection: vi.fn(),
    onDeleteSelected: vi.fn(),
    pendingIntent: null,
    onSaveDraft: vi.fn(),
    onComplete: vi.fn(),
  },
});

describe('LossActions', () => {
  it('shows bulk actions for selected entries and delegates clearing and deletion', async () => {
    const user = userEvent.setup();
    const { onClearSelection, onDeleteSelected } = setup({
      selectedCount: 2,
      onClearSelection: vi.fn(),
      onDeleteSelected: vi.fn(),
    });
    const actions = screen.getByRole('complementary', {
      name: 'Loss entry bulk actions',
    });

    expect(within(actions).getByText('2 selected')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Save draft' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Finalize loss' })
    ).not.toBeInTheDocument();

    await user.click(
      within(actions).getByRole('button', { name: 'Clear selection' })
    );
    expect(onClearSelection).toHaveBeenCalledOnce();

    await user.click(within(actions).getByRole('button', { name: 'Delete' }));
    expect(onDeleteSelected).toHaveBeenCalledOnce();
  });

  it('saves a draft without confirmation', async () => {
    const user = userEvent.setup();
    const { onSaveDraft } = setup({ onSaveDraft: vi.fn() });

    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(onSaveDraft).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Review updates' })
    ).not.toBeInTheDocument();
  });

  it('only completes after confirmation and allows cancellation', async () => {
    const user = userEvent.setup();
    const { onComplete } = setup({ onComplete: vi.fn() });

    await user.click(screen.getByRole('button', { name: 'Finalize loss' }));
    const dialog = screen.getByRole('dialog', { name: 'Finalize loss' });
    expect(onComplete).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(onComplete).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Finalize loss' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Finalize loss' })).getByRole(
        'button',
        { name: 'Finalize loss' }
      )
    );
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it.each([
    ['draft', 'Saving...', 'Finalize loss'],
    ['complete', 'Save draft', 'Finalizing...'],
  ] as const)('shows progress and disables actions while %s is pending', (pendingIntent, draftLabel, completeLabel) => {
    setup({ pendingIntent });

    expect(screen.getByRole('button', { name: draftLabel })).toBeDisabled();
    expect(screen.getByRole('button', { name: completeLabel })).toBeDisabled();
  });

  it('allows completion attempts from the action bar', async () => {
    const user = userEvent.setup();
    const { onComplete } = setup({ onComplete: vi.fn() });

    expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Finalize loss' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Finalize loss' }));
    const confirm = within(
      screen.getByRole('dialog', { name: 'Finalize loss' })
    ).getByRole('button', { name: 'Finalize loss' });
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it('shows the product count without a total before the loss is valued', () => {
    setup({ count: 2 });

    expect(
      within(
        screen.getByRole('complementary', { name: 'Loss actions' })
      ).getByText('2 products')
    ).toBeVisible();
    expect(screen.queryByText(/\$/)).not.toBeInTheDocument();
  });
});
