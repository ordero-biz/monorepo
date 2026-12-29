import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ListFiltersDrawer } from './ListFiltersDrawer';
import { ListFiltersSection } from './ListFiltersSection';

const onResetMock = vi.fn();

const renderDrawer = (activeCount: number, resultsCount?: number) =>
  render(
    <ListFiltersDrawer
      activeCount={activeCount}
      onReset={onResetMock}
      resultsCount={resultsCount}
    >
      <ListFiltersSection title="Supplier">
        <p>All suppliers</p>
      </ListFiltersSection>
    </ListFiltersDrawer>
  );

describe('ListFiltersDrawer', () => {
  beforeEach(() => {
    onResetMock.mockReset();
  });

  it('opens the filters panel with labelled sections and disabled Clear all', async () => {
    const user = userEvent.setup();

    renderDrawer(0);
    await user.click(screen.getByRole('button', { name: 'Filters' }));

    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Supplier' })).toHaveTextContent(
      'All suppliers'
    );
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Show results' })
    ).toBeInTheDocument();
  });

  it('shows the number of applied filters and clears them', async () => {
    const user = userEvent.setup();

    renderDrawer(2, 25);
    const trigger = screen.getByRole('button', { name: 'Filters, 2 applied' });
    expect(trigger).toHaveTextContent('2');

    await user.click(trigger);
    const clearButton = screen.getByRole('button', { name: 'Clear all' });
    expect(clearButton).toBeEnabled();
    await user.click(clearButton);

    expect(onResetMock).toHaveBeenCalledOnce();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Show 25 results' })
    ).toHaveFocus();
  });

  it('closes from Show results and returns focus to the trigger', async () => {
    const user = userEvent.setup();

    renderDrawer(1, 1);
    const trigger = screen.getByRole('button', { name: 'Filters, 1 applied' });

    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Show 1 result' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
