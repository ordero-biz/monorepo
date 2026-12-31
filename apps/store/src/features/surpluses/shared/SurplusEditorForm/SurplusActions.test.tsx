import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { SurplusActions } from './SurplusActions';
import type { SurplusActionsProps } from './types';

const { setup } = prepareStoreSetup<SurplusActionsProps>({
  component: SurplusActions,
  props: {
    count: 1,
    selectedCount: 0,
    onClearSelection: vi.fn(),
    onDeleteSelected: vi.fn(),
    total: 560,
    pendingIntent: null,
    onComplete: vi.fn(),
  },
});

describe('SurplusActions', () => {
  it('shows bulk actions for selected entries and delegates clearing and deletion', async () => {
    const user = userEvent.setup();
    const { onClearSelection, onDeleteSelected } = setup({
      selectedCount: 2,
      onClearSelection: vi.fn(),
      onDeleteSelected: vi.fn(),
    });
    const actions = screen.getByRole('complementary', {
      name: 'Surplus entry bulk actions',
    });

    expect(within(actions).getByText('2 selected')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Save draft' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Finalize surplus' })
    ).not.toBeInTheDocument();

    await user.click(
      within(actions).getByRole('button', { name: 'Clear selection' })
    );
    expect(onClearSelection).toHaveBeenCalledOnce();

    await user.click(within(actions).getByRole('button', { name: 'Delete' }));
    expect(onDeleteSelected).toHaveBeenCalledOnce();
  });

  it('exposes Save draft as the form submit button', () => {
    setup();

    expect(screen.getByRole('button', { name: 'Save draft' })).toHaveAttribute(
      'type',
      'submit'
    );
    expect(
      screen.queryByRole('button', { name: 'Review updates' })
    ).not.toBeInTheDocument();
  });

  it('only completes after confirmation and allows cancellation', async () => {
    const user = userEvent.setup();
    const { onComplete } = setup({ onComplete: vi.fn() });

    await user.click(screen.getByRole('button', { name: 'Finalize surplus' }));
    const dialog = screen.getByRole('dialog', { name: 'Finalize surplus' });
    expect(
      within(dialog).getByText(
        'This action cannot be undone. The products will be added to the warehouse stock and the surplus will no longer be editable.'
      )
    ).toBeVisible();
    expect(onComplete).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(onComplete).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Finalize surplus' }));
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Finalize surplus' })
      ).getByRole('button', { name: 'Finalize surplus' })
    );
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it.each([
    ['draft', 'Saving...', 'Finalize surplus'],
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
    expect(
      screen.getByRole('button', { name: 'Finalize surplus' })
    ).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Finalize surplus' }));
    const confirm = within(
      screen.getByRole('dialog', { name: 'Finalize surplus' })
    ).getByRole('button', { name: 'Finalize surplus' });
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(onComplete).toHaveBeenCalledOnce();
  });
});
