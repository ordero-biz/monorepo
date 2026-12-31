import { createStore } from '@tanstack/react-store';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { createCollectionCells } from './createCollectionCells';
import { createCollectionBlurStore } from './utils/collectionBlur';
import { createEntryErrors } from './utils/collectionErrors';

it('subscribes only to the requested cell and reveals the error after blur or submit', async () => {
  const user = userEvent.setup();
  const errors = createEntryErrors();
  errors.cells.set('a.note', 'Required');
  const store = createStore({
    isSubmitting: false,
    submissionAttempts: 0,
    rows: [
      { clientId: 'a', note: '' },
      { clientId: 'b', note: 'second' },
    ],
    errors: { onChange: errors },
  });
  type State = ReturnType<typeof store.get>;
  const createCell = createCollectionCells({
    name: 'items',
    selectEntries: (state: State) => state.rows,
    selectErrors: (state: State) => state.errors,
  });
  const rendered = vi.fn();
  const Note = createCell(
    'note',
    ({ name, value, onBlur, onValueChange, errorText, disabled }) => {
      rendered();
      return (
        <input
          aria-label="Note"
          name={name}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          onBlur={onBlur}
          disabled={disabled}
          aria-invalid={!!errorText}
        />
      );
    }
  );
  const blurredFields = createCollectionBlurStore();
  const onEdit = vi.fn();
  render(
    <Note
      store={store}
      blurredFields={blurredFields}
      index={0}
      clientId="a"
      onEdit={onEdit}
    />
  );
  const note = screen.getByRole('textbox', { name: 'Note' });
  expect(note).toHaveAttribute('name', 'items[0].note');
  expect(note).toBeValid();
  rendered.mockClear();
  act(() =>
    store.setState((state) => ({
      ...state,
      rows: [state.rows[0], { clientId: 'b', note: 'changed' }],
    }))
  );
  expect(rendered).not.toHaveBeenCalled();
  await user.type(note, 'x');
  expect(onEdit).toHaveBeenCalledWith({
    field: 'note',
    index: 0,
    clientId: 'a',
    value: 'x',
  });
  await user.tab();
  expect(note).toBeInvalid();
  act(() => blurredFields.actions.reset());
  expect(note).toBeValid();
  act(() => store.setState((state) => ({ ...state, submissionAttempts: 1 })));
  expect(note).toBeInvalid();
});
