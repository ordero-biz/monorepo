import { updateErrors } from './collectionErrors';

describe('updateErrors without an existing error map', () => {
  const edit = {
    current: undefined,
    keys: ['a.amount'],
    changedIds: ['a'],
  };

  it('records the first invalid edit as a client error', () => {
    const errors = updateErrors({ ...edit, message: 'Over limit' });

    expect(errors?.onChange).toMatchObject({
      cells: new Map([['a.amount', 'Over limit']]),
    });
    expect(errors?.onSubmit).toBeUndefined();
  });

  it('skips the error update for a valid first edit', () => {
    expect(updateErrors(edit)).toBeUndefined();
  });
});
