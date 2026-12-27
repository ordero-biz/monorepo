import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { ListAppliedFilters } from './ListAppliedFilters';
import type { ListAppliedFilter } from './types';

const onClearMock = vi.fn();
const onRemoveMock = vi.fn();

const renderAppliedFilters = (filters: ListAppliedFilter[]) => {
  const focusTargetRef = createRef<HTMLButtonElement>();

  render(
    <>
      <button ref={focusTargetRef} type="button">
        Filters
      </button>
      <ListAppliedFilters
        filters={filters}
        focusTargetRef={focusTargetRef}
        onClear={onClearMock}
      />
    </>
  );
};

const createValue = (id: string, label: string) => ({
  id,
  label,
  onRemove: onRemoveMock,
});

describe('ListAppliedFilters', () => {
  beforeEach(() => {
    onClearMock.mockReset();
    onRemoveMock.mockReset();
  });

  it('renders nothing when no filter has a value', () => {
    renderAppliedFilters([{ id: 'category', label: 'Category', values: [] }]);

    expect(
      screen.queryByRole('list', { name: 'Applied filters' })
    ).not.toBeInTheDocument();
  });

  it('moves focus to the focus target after removing the last value', async () => {
    const user = userEvent.setup();

    renderAppliedFilters([
      {
        id: 'category',
        label: 'Category',
        values: [createValue('4', 'Grains')],
      },
    ]);

    expect(
      screen.getByRole('list', { name: 'Applied filters' })
    ).toHaveTextContent('Category:Grains');

    await user.click(
      screen.getByRole('button', { name: 'Remove Category Grains' })
    );

    expect(onRemoveMock).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Filters' })).toHaveFocus();
  });

  it('keeps focus on Clear all while other values remain', async () => {
    const user = userEvent.setup();

    renderAppliedFilters([
      {
        id: 'weight',
        label: 'Weight',
        values: [createValue('1', '1 kg'), createValue('5', '5 kg')],
      },
    ]);

    await user.click(
      screen.getByRole('button', { name: 'Remove Weight 1 kg' })
    );

    expect(screen.getByRole('button', { name: 'Clear all' })).toHaveFocus();
  });

  it('clears all filters and moves focus to the focus target', async () => {
    const user = userEvent.setup();

    renderAppliedFilters([
      {
        id: 'category',
        label: 'Category',
        values: [createValue('4', 'Grains')],
      },
    ]);

    await user.click(screen.getByRole('button', { name: 'Clear all' }));

    expect(onClearMock).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Filters' })).toHaveFocus();
  });
});
