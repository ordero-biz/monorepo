import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { createCollectionBlurStore, createEditableCollection } from '../index';
import type { ErrorChannels } from '../types';
import { entryMessage, isEntryErrors } from './collectionErrors';

type Row = { clientId: string; limit: number; amount: number; note: string };
type Form = {
  state: { isSubmitting: boolean };
  rows: Row[];
  errors: ErrorChannels;
};

const setup = (dependent = false) => {
  const form: Form = {
    state: { isSubmitting: false },
    rows: [
      { clientId: 'a', limit: 10, amount: 5, note: '' },
      { clientId: 'b', limit: 12, amount: 6, note: '' },
    ],
    errors: {},
  };
  const validate = vi.fn(
    ({ value, field }: { value: Row; field: 'limit' | 'amount' }) =>
      field === 'amount' && value.amount > value.limit
        ? 'Over limit'
        : undefined
  );
  const collection = createEditableCollection<Form, Row, 'limit' | 'amount'>({
    name: 'items',
    revalidateOnChange: dependent ? { limit: ['amount'] } : undefined,
    fields: { limit: 'validate', amount: 'validate', note: 'editOnly' },
    isBlank: (row) => !row.limit && !row.amount && !row.note,
    validate,
    mapField: (field) => (field === 'description' ? 'note' : field),
    mapHeader: (path) => path,
    readEntries: (form) => form.rows,
    writeEntries: (form, rows) => {
      form.rows = rows;
    },
    readErrors: (form) => form.errors,
    writeErrors: (form, errors) => {
      form.errors = errors;
    },
  });
  return { form, validate, ...collection };
};

describe('editable collection', () => {
  it('requires a policy for every editable field and excludes clientId', () => {
    type Fields = Parameters<
      typeof createEditableCollection<Form, Row, 'limit' | 'amount'>
    >[0]['fields'];
    expectTypeOf<Fields>().toEqualTypeOf<{
      limit: 'validate';
      amount: 'validate';
      note: 'editOnly';
    }>();
  });

  it('validates the edited field and preserves other server errors until their own edit', () => {
    const { form, validate, editEntry, mapFieldErrors } = setup();
    const before = form.rows;
    form.errors.onSubmit = mapFieldErrors({
      fieldErrors: {
        'items[0].amount': 'Rejected amount',
        'items[0].description': 'Rejected note',
      },
      submittedEntryIds: ['a', 'b'],
      currentEntries: before,
    }).items;
    editEntry(form, { index: 0, clientId: 'a', field: 'limit', value: 12 });
    expect(form.rows).not.toBe(before);
    expect(form.rows[0]).not.toBe(before[0]);
    expect(before[0].limit).toBe(10);
    expect(form.rows[1]).toBe(before[1]);
    expect(validate).toHaveBeenCalledExactlyOnceWith({
      value: form.rows[0],
      field: 'limit',
    });
    expect(entryMessage(form.errors, 'a.amount')).toBe('Rejected amount');
    editEntry(form, { index: 0, clientId: 'a', field: 'note', value: 'fixed' });
    expect(validate).toHaveBeenCalledOnce();
    expect(entryMessage(form.errors, 'a.note')).toBeUndefined();
    expect(entryMessage(form.errors, 'a.amount')).toBe('Rejected amount');
    editEntry(form, { index: 0, clientId: 'a', field: 'amount', value: 13 });
    expect(entryMessage(form.errors, 'a.amount')).toBe('Over limit');
    editEntry(form, { index: 0, clientId: 'a', field: 'amount', value: 12 });
    expect(entryMessage(form.errors, 'a.amount')).toBeUndefined();
  });

  it('updates dependent validation without dismissing a server error on an untouched field', () => {
    const { form, editEntry, mapFieldErrors } = setup(true);
    const changeLimit = (value: number) =>
      editEntry(form, { index: 0, clientId: 'a', field: 'limit', value });
    changeLimit(3);
    expect(entryMessage(form.errors, 'a.amount')).toBe('Over limit');
    changeLimit(10);
    expect(entryMessage(form.errors, 'a.amount')).toBeUndefined();
    form.errors.onSubmit = mapFieldErrors({
      fieldErrors: { 'items[0].amount': 'Rejected amount' },
      submittedEntryIds: ['a', 'b'],
      currentEntries: form.rows,
    }).items;
    changeLimit(4);
    expect(entryMessage(form.errors, 'a.amount')).toBe('Rejected amount');
    expect(entryMessage({ onChange: form.errors.onChange }, 'a.amount')).toBe(
      'Over limit'
    );
    editEntry(form, { index: 0, clientId: 'a', field: 'amount', value: 2 });
    expect(entryMessage(form.errors, 'a.amount')).toBeUndefined();
  });

  it('validates every configured field on submit and skips optional blank rows', () => {
    const { form, validate, validateEntries } = setup();
    const value = [
      ...form.rows,
      { clientId: 'c', limit: 0, amount: 0, note: '' },
    ];
    expect(validateEntries({ value })).toBeUndefined();
    expect(
      validate.mock.calls.map(([{ field, value }]) => [value.clientId, field])
    ).toEqual([
      ['a', 'limit'],
      ['a', 'amount'],
      ['b', 'limit'],
      ['b', 'amount'],
    ]);
  });

  it('prioritizes server messages and ignores unrelated error shapes', () => {
    const { form, validateEntries, mapFieldErrors } = setup();
    form.rows[0].amount = 11;
    const onChange = validateEntries({ value: form.rows });
    const onSubmit = mapFieldErrors({
      fieldErrors: { 'items[0].amount': 'Rejected' },
      submittedEntryIds: ['a'],
      currentEntries: form.rows,
    }).items;
    expect(entryMessage({ onChange, onSubmit }, 'a.amount')).toBe('Rejected');
    expect(entryMessage({ onChange }, 'a.amount')).toBe('Over limit');
    expect(isEntryErrors({ cells: new Map(), rows: new Map() })).toBe(false);
    expect(isEntryErrors(null)).toBe(false);
    expect(isEntryErrors('Other error')).toBe(false);
  });

  it('ignores stale callbacks and edits during submission', () => {
    const { form, editEntry, validate } = setup();
    const before = form.rows;
    editEntry(form, { index: 0, clientId: 'b', field: 'amount', value: 30 });
    form.state.isSubmitting = true;
    editEntry(form, { index: 0, clientId: 'a', field: 'amount', value: 30 });
    expect(form.rows).toBe(before);
    expect(validate).not.toHaveBeenCalled();
  });

  it('keeps errors and blur state with surviving IDs across deletion', () => {
    const { form, mapFieldErrors, removeEntries, editEntry } = setup();
    const blurredFields = createCollectionBlurStore();
    blurredFields.actions.mark('a.note');
    blurredFields.actions.mark('b.amount');
    form.errors.onSubmit = mapFieldErrors({
      fieldErrors: {
        'items[0].description': 'Fix note',
        'items[0]': 'Check row',
        'items.1.amount': 'Check amount',
        items: 'Check list',
      },
      submittedEntryIds: ['a', 'b'],
      currentEntries: form.rows,
    }).items;
    expect(entryMessage(form.errors, 'a.note')).toBe('Fix note');
    removeEntries({ form, ids: new Set(['a']), blurredFields });
    expect(form.rows.map((row) => row.clientId)).toEqual(['b']);
    expect(blurredFields.get().blurred).toEqual(new Set(['b.amount']));
    const errors = form.errors.onSubmit;
    expect(isEntryErrors(errors) && errors.rows.size).toBe(0);
    expect(entryMessage(form.errors, 'a.note')).toBeUndefined();
    expect(entryMessage(form.errors, 'b.amount')).toBe('Check amount');
    editEntry(form, { clientId: 'b', index: 0, field: 'amount', value: 5 });
    expect(entryMessage(form.errors, 'b.amount')).toBeUndefined();
    expect(form.errors.onSubmit).toMatchObject({ collection: ['Check list'] });
  });
});
