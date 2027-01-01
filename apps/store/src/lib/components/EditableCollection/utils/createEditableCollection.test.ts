import { FormApi } from '@tanstack/react-form';
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { createCollectionBlurStore, createEditableCollection } from '../index';
import { entryMessage, isEntryErrors } from './collectionErrors';

type Row = { clientId: string; limit: number; amount: number; note: string };

const setup = (dependent = false) => {
  const items: Row[] = [
    { clientId: 'a', limit: 10, amount: 5, note: '' },
    { clientId: 'b', limit: 12, amount: 6, note: '' },
  ];
  const form = new FormApi({ defaultValues: { items } });
  const getErrors = () => form.getFieldMeta('items')?.errorMap ?? {};
  const reject = (onSubmit: unknown) =>
    form.setFieldMeta('items', (prev) => ({
      ...prev,
      errorMap: { ...prev?.errorMap, onSubmit },
    }));
  const validate = vi.fn(
    ({ value, field }: { value: Row; field: 'limit' | 'amount' }) =>
      field === 'amount' && value.amount > value.limit
        ? 'Over limit'
        : undefined
  );
  const collection = createEditableCollection({
    name: 'items',
    revalidateOnChange: dependent ? { limit: ['amount'] } : undefined,
    fields: { limit: 'validate', amount: 'validate', note: 'editOnly' },
    isBlank: (row: Row) => !row.limit && !row.amount && !row.note,
    validate,
    mapField: (field) => (field === 'description' ? 'note' : field),
    mapHeader: (path) => path,
  });
  return { form, getErrors, reject, validate, ...collection };
};

describe('editable collection', () => {
  it('requires a policy for every editable field and excludes clientId', () => {
    type Fields = Parameters<
      typeof createEditableCollection<'items', Row, 'limit' | 'amount'>
    >[0]['fields'];
    expectTypeOf<Fields>().toEqualTypeOf<{
      limit: 'validate';
      amount: 'validate';
      note: 'editOnly';
    }>();
  });

  it('requires the named array with the configured row shape', () => {
    const { editEntry, form } = setup();
    type BoundForm = Parameters<typeof editEntry>[0];
    expectTypeOf(form).toExtend<BoundForm>();
    const wrongName = new FormApi({
      defaultValues: { other: form.state.values.items },
    });
    const wrongRow = new FormApi({
      defaultValues: { items: [{ clientId: 'a' }] },
    });
    expectTypeOf(wrongName).not.toExtend<BoundForm>();
    expectTypeOf(wrongRow).not.toExtend<BoundForm>();
  });

  it('batches form-owned messages and clears their source with the last error', () => {
    const { form, updateFormErrors, selectFormErrors } = setup();
    const write = vi.spyOn(form, 'setFieldMeta');
    updateFormErrors(form, (setError) => {
      setError('a', 'amount', 'Duplicate');
      setError('b', 'amount', 'Duplicate');
    });
    const original = selectFormErrors(form.state);
    expect(write).toHaveBeenCalledTimes(1);
    expect(form.getFieldMeta('items')?.errorSourceMap.onDynamic).toBe('form');
    updateFormErrors(form, (setError) => setError('a', 'amount', 'Duplicate'));
    expect(write).toHaveBeenCalledTimes(1);
    updateFormErrors(form, (setError) => setError('a', 'amount', undefined));
    expect(entryMessage(original, 'a.amount')).toBe('Duplicate');
    const current = selectFormErrors(form.state);
    expect(entryMessage(current, 'a.amount')).toBeUndefined();
    expect(entryMessage(current, 'b.amount')).toBe('Duplicate');
    updateFormErrors(form, (setError) => setError('b', 'amount', undefined));
    expect(selectFormErrors(form.state).onChange).toBeUndefined();
    expect(
      form.getFieldMeta('items')?.errorSourceMap.onDynamic
    ).toBeUndefined();
  });

  it('keeps server errors separate from form validation and clears only edited rows', () => {
    const {
      form,
      reject,
      mapFieldErrors,
      updateFormErrors,
      selectFormErrors,
      clearFieldErrors,
    } = setup();
    const server = mapFieldErrors({
      fieldErrors: {
        'items[0].amount': 'Rejected',
        'items[1].amount': 'Other row',
        'items[0].note': 'Other field',
      },
      submittedEntryIds: ['a', 'b'],
      currentEntries: form.state.values.items,
    }).items;
    reject(server);
    updateFormErrors(form, (setError) => setError('a', 'amount', 'Over limit'));
    expect(selectFormErrors(form.state).onSubmit).toBe(server);
    clearFieldErrors(form, 'amount', ['a']);
    const errors = selectFormErrors(form.state);
    expect(entryMessage(errors, 'a.amount')).toBe('Over limit');
    expect(entryMessage(errors, 'b.amount')).toBe('Other row');
    expect(entryMessage(errors, 'a.note')).toBe('Other field');
  });

  it('selects errors on the same field as the targeted write', () => {
    const { form, editEntry, selectErrors } = setup();
    const write = vi.spyOn(form, 'setFieldValue');
    editEntry(form, { index: 0, clientId: 'a', field: 'amount', value: 13 });
    expect(write).toHaveBeenCalledExactlyOnceWith(
      'items',
      form.state.values.items,
      { dontValidate: true }
    );
    expect(entryMessage(selectErrors(form.state), 'a.amount')).toBe(
      'Over limit'
    );
    expect(form.getFieldMeta('items')?.isDirty).toBe(true);
  });

  it('validates the edited field and preserves other server errors until their own edit', () => {
    const { form, getErrors, reject, validate, editEntry, mapFieldErrors } =
      setup();
    const before = form.state.values.items;
    reject(
      mapFieldErrors({
        fieldErrors: {
          'items[0].amount': 'Rejected amount',
          'items[0].description': 'Rejected note',
        },
        submittedEntryIds: ['a', 'b'],
        currentEntries: before,
      }).items
    );
    editEntry(form, { index: 0, clientId: 'a', field: 'limit', value: 12 });
    expect(form.state.values.items).not.toBe(before);
    expect(form.state.values.items[0]).not.toBe(before[0]);
    expect(before[0].limit).toBe(10);
    expect(form.state.values.items[1]).toBe(before[1]);
    expect(validate).toHaveBeenCalledExactlyOnceWith({
      value: form.state.values.items[0],
      field: 'limit',
    });
    expect(entryMessage(getErrors(), 'a.amount')).toBe('Rejected amount');
    editEntry(form, { index: 0, clientId: 'a', field: 'note', value: 'fixed' });
    expect(validate).toHaveBeenCalledOnce();
    expect(entryMessage(getErrors(), 'a.note')).toBeUndefined();
    expect(entryMessage(getErrors(), 'a.amount')).toBe('Rejected amount');
    editEntry(form, { index: 0, clientId: 'a', field: 'amount', value: 13 });
    expect(entryMessage(getErrors(), 'a.amount')).toBe('Over limit');
    editEntry(form, { index: 0, clientId: 'a', field: 'amount', value: 12 });
    expect(entryMessage(getErrors(), 'a.amount')).toBeUndefined();
  });

  it('updates dependent validation without dismissing a server error on an untouched field', () => {
    const { form, getErrors, reject, editEntry, mapFieldErrors } = setup(true);
    const changeLimit = (value: number) =>
      editEntry(form, { index: 0, clientId: 'a', field: 'limit', value });
    changeLimit(3);
    expect(entryMessage(getErrors(), 'a.amount')).toBe('Over limit');
    changeLimit(10);
    expect(entryMessage(getErrors(), 'a.amount')).toBeUndefined();
    reject(
      mapFieldErrors({
        fieldErrors: { 'items[0].amount': 'Rejected amount' },
        submittedEntryIds: ['a', 'b'],
        currentEntries: form.state.values.items,
      }).items
    );
    changeLimit(4);
    expect(entryMessage(getErrors(), 'a.amount')).toBe('Rejected amount');
    expect(entryMessage({ onChange: getErrors().onChange }, 'a.amount')).toBe(
      'Over limit'
    );
    editEntry(form, { index: 0, clientId: 'a', field: 'amount', value: 2 });
    expect(entryMessage(getErrors(), 'a.amount')).toBeUndefined();
  });

  it('validates every configured field on submit and skips optional blank rows', () => {
    const { form, validate, validateEntries } = setup();
    const value = [
      ...form.state.values.items,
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
    form.setFieldValue('items[0].amount', 11);
    const onChange = validateEntries({ value: form.state.values.items });
    const onSubmit = mapFieldErrors({
      fieldErrors: { 'items[0].amount': 'Rejected' },
      submittedEntryIds: ['a'],
      currentEntries: form.state.values.items,
    }).items;
    expect(entryMessage({ onChange, onSubmit }, 'a.amount')).toBe('Rejected');
    expect(entryMessage({ onChange }, 'a.amount')).toBe('Over limit');
    expect(isEntryErrors({ cells: new Map(), rows: new Map() })).toBe(false);
    expect(isEntryErrors(null)).toBe(false);
    expect(isEntryErrors('Other error')).toBe(false);
  });

  it('ignores stale callbacks and edits during submission', () => {
    const { form, editEntry, validate } = setup();
    const before = form.state.values.items;
    editEntry(form, { index: 0, clientId: 'b', field: 'amount', value: 30 });
    form.baseStore.setState((state) => ({ ...state, isSubmitting: true }));
    editEntry(form, { index: 0, clientId: 'a', field: 'amount', value: 30 });
    expect(form.state.values.items).toBe(before);
    expect(validate).not.toHaveBeenCalled();
  });

  it('clears form-owned cell errors when deleting rows and releases the last error', () => {
    const { form, updateFormErrors, selectFormErrors, removeEntries } = setup();
    const blurredFields = createCollectionBlurStore();
    updateFormErrors(form, (setError) => {
      setError('a', 'amount', 'First');
      setError('b', 'limit', 'Second');
    });
    const original = selectFormErrors(form.state);
    expect(form.state.isValid).toBe(false);

    removeEntries({ form, ids: new Set(['a']), blurredFields });
    const current = selectFormErrors(form.state);
    expect(entryMessage(current, 'a.amount')).toBeUndefined();
    expect(entryMessage(current, 'b.limit')).toBe('Second');
    expect(entryMessage(original, 'a.amount')).toBe('First');
    expect(form.getFieldMeta('items')?.errorSourceMap.onDynamic).toBe('form');

    removeEntries({ form, ids: new Set(['b']), blurredFields });
    expect(selectFormErrors(form.state).onChange).toBeUndefined();
    expect(
      form.getFieldMeta('items')?.errorSourceMap.onDynamic
    ).toBeUndefined();
    expect(form.state.isValid).toBe(true);
  });

  it('preserves collection notices when deleting rows with form-owned row errors', () => {
    const { form, mapFieldErrors, selectFormErrors, removeEntries } = setup();
    const errors = mapFieldErrors({
      fieldErrors: {
        'items[0]': 'Check first row',
        'items[1]': 'Check second row',
        items: 'Check list',
      },
      submittedEntryIds: ['a', 'b'],
      currentEntries: form.state.values.items,
    }).items;
    form.setFieldMeta('items', (meta) => ({
      ...meta,
      errorMap: { ...meta?.errorMap, onDynamic: errors },
      errorSourceMap: { ...meta?.errorSourceMap, onDynamic: 'form' },
    }));

    removeEntries({
      form,
      ids: new Set(['a', 'b']),
      blurredFields: createCollectionBlurStore(),
    });
    expect(selectFormErrors(form.state).onChange).toMatchObject({
      rows: new Map(),
      collection: ['Check list'],
    });
    expect(form.getFieldMeta('items')?.errorSourceMap.onDynamic).toBe('form');
  });

  it('keeps errors and blur state with surviving IDs across deletion', () => {
    const {
      form,
      getErrors,
      reject,
      mapFieldErrors,
      removeEntries,
      editEntry,
    } = setup();
    const blurredFields = createCollectionBlurStore();
    blurredFields.actions.mark('a.note');
    blurredFields.actions.mark('b.amount');
    reject(
      mapFieldErrors({
        fieldErrors: {
          'items[0].description': 'Fix note',
          'items[0]': 'Check row',
          'items.1.amount': 'Check amount',
          items: 'Check list',
        },
        submittedEntryIds: ['a', 'b'],
        currentEntries: form.state.values.items,
      }).items
    );
    expect(entryMessage(getErrors(), 'a.note')).toBe('Fix note');
    removeEntries({ form, ids: new Set(['a']), blurredFields });
    expect(form.state.values.items.map((row) => row.clientId)).toEqual(['b']);
    expect(blurredFields.get().blurred).toEqual(new Set(['b.amount']));
    const errors = getErrors().onSubmit;
    expect(isEntryErrors(errors) && errors.rows.size).toBe(0);
    expect(entryMessage(getErrors(), 'a.note')).toBeUndefined();
    expect(entryMessage(getErrors(), 'b.amount')).toBe('Check amount');
    editEntry(form, { clientId: 'b', index: 0, field: 'amount', value: 5 });
    expect(entryMessage(getErrors(), 'b.amount')).toBeUndefined();
    expect(getErrors().onSubmit).toMatchObject({ collection: ['Check list'] });
  });
});
