import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ListFiltersDrawer } from './ListFiltersDrawer';
import { ListFiltersSection } from './ListFiltersSection';

const onResetMock = vi.fn();

const renderDrawer = (activeCount: number) =>
  render(
    <ListFiltersDrawer activeCount={activeCount} onReset={onResetMock}>
      <ListFiltersSection title="Supplier">
        <p>All suppliers</p>
      </ListFiltersSection>
    </ListFiltersDrawer>
  );

describe('ListFiltersDrawer', () => {
  beforeEach(() => {
    onResetMock.mockReset();
  });

  it('opens the filters panel with labelled sections', async () => {
    const user = userEvent.setup();

    renderDrawer(0);
    await user.click(screen.getByRole('button', { name: 'Filters' }));

    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Supplier' })).toHaveTextContent(
      'All suppliers'
    );
    // Stays enabled so focus is not lost when a reset leaves nothing applied.
    expect(screen.getByRole('button', { name: 'Reset filters' })).toBeEnabled();
  });

  it('shows the number of applied filters and resets them', async () => {
    const user = userEvent.setup();

    renderDrawer(2);
    const trigger = screen.getByRole('button', { name: 'Filters, 2 applied' });
    expect(trigger).toHaveTextContent('2');

    await user.click(trigger);
    const resetButton = screen.getByRole('button', { name: 'Reset filters' });
    expect(resetButton).toHaveAccessibleDescription('2 applied');
    await user.click(resetButton);

    expect(onResetMock).toHaveBeenCalledOnce();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('closes from Show results and returns focus to the trigger', async () => {
    const user = userEvent.setup();

    renderDrawer(1);
    const trigger = screen.getByRole('button', { name: 'Filters, 1 applied' });

    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Show results' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
