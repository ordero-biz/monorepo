import { createStore } from '@tanstack/react-store';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { CollectionErrorSummary } from './CollectionErrorSummary';
import { useEditableCollectionTable } from './hooks/useEditableCollectionTable';
import { createCollectionBlurStore } from './utils/collectionBlur';
import { createEntryErrors } from './utils/collectionErrors';

it('remounting the summary preserves selection focus until another submission', async () => {
  const user = userEvent.setup();
  const blurredFields = createCollectionBlurStore();
  const errors = createEntryErrors();
  errors.cells.set('a.note', 'Required');
  const store = createStore({ isSubmitting: false, submissionAttempts: 1 });
  const rows = [{ clientId: 'a' }];
  const Editor = ({ selected }: { selected: boolean }) => {
    const { bodyRef, errorRecovery } = useEditableCollectionTable({
      rows,
      getRows: () => rows,
      getRowCheckboxAriaLabel: () => 'Select row',
      selectAllCheckboxAriaLabel: 'Select all',
      isSubmitting: () => false,
      pushRow: () => {},
      removeRows: () => {},
      createEmptyRow: (clientId) => ({ clientId }),
      hasOnlyBlankRow: () => false,
    });
    return (
      <form>
        <table>
          <tbody ref={bodyRef}>
            <tr>
              <td>
                <input type="checkbox" aria-label="Select row" />
                <input aria-label="Note" aria-invalid="true" />
              </td>
            </tr>
          </tbody>
        </table>
        <CollectionErrorSummary
          blurredFields={blurredFields}
          key={selected ? 'bulk' : 'normal'}
          {...errorRecovery}
          store={store}
          selectErrors={() => ({ onChange: errors })}
          disabled={false}
          itemLabel="Item"
        />
      </form>
    );
  };
  const { rerender } = render(<Editor selected={false} />);
  const note = screen.getByRole('textbox', { name: 'Note' });
  await waitFor(() => expect(note).toHaveFocus());
  const selection = screen.getByRole('checkbox', { name: 'Select row' });
  await user.click(selection);
  rerender(<Editor selected />);
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  expect(selection).toHaveFocus();
  act(() => store.setState((state) => ({ ...state, submissionAttempts: 2 })));
  await waitFor(() => expect(note).toHaveFocus());
});
