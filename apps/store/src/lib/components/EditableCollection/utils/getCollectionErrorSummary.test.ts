import { createEntryErrors } from './collectionErrors';
import { getCollectionErrorSummary } from './getCollectionErrorSummary';

it('uses current row order and counts each invalid row once across both channels', () => {
  const onChange = createEntryErrors();
  onChange.cells.set('a.quantity', 'Required');
  onChange.cells.set('removed.quantity', 'Required');
  const onSubmit = createEntryErrors();
  onSubmit.cells.set('a.unit', 'Invalid');
  onSubmit.cells.set('b.1.note', 'Rejected');
  onSubmit.collection.push('Check list');
  onSubmit.rows.set('removed', ['Stale']);
  onSubmit.rows.set('c', ['Check row', 'Check row']);
  expect(
    getCollectionErrorSummary({
      entries: [{ clientId: 'c' }, { clientId: 'b.1' }, { clientId: 'a' }],
      onChange,
      onSubmit,
    })
  ).toEqual({
    count: 2,
    first: 'b.1',
    rowNumber: 2,
    notices: [
      { message: 'Check list' },
      { rowNumber: 1, message: 'Check row' },
    ],
  });
});
