import type { AnyFieldLikeMetaBase } from '@tanstack/react-form';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { createEntryErrors } from './collectionErrors';
import {
  clearResolvedDuplicateCellErrors,
  mapCollectionApiError,
} from './mapCollectionApiError';
import { mapCollectionFieldErrors } from './mapCollectionFieldErrors';

type TestEntry = {
  clientId: string;
  productVariant: { id: number } | null;
};

const mapTestFieldErrors = (input: {
  fieldErrors?: Record<string, string>;
  submittedEntryIds: readonly string[];
  currentEntries: readonly TestEntry[];
}) =>
  mapCollectionFieldErrors({
    ...input,
    name: 'entries',
    fields: { productVariant: 'validate', quantity: 'validate' },
    mapField: (field) => field.replace(/^productVariantId$/, 'productVariant'),
    mapHeader: (path) => path.replace(/^supplierId$/, 'supplier'),
  });

const mountedFormApi = {
  fieldInfo: {
    supplier: { instance: {} },
    supplyNumber: { instance: {} },
    entries: { instance: {} },
  },
};

describe('mapCollectionApiError', () => {
  it('maps header and row VALIDATION_ERROR codes without emitting a redundant toast', () => {
    const result = mapCollectionApiError({
      error: {
        status: 400,
        message: 'Bad Request',
        code: API_ERROR_CODES.VALIDATION_ERROR,
        details: {
          supplierId: { code: 'SUPPLY_SUPPLIER_ID_CANNOT_BE_NULL' },
          'entries[0].quantity': { code: 'SUPPLY_ENTRY_QTY_MUST_BE_POSITIVE' },
        },
      },
      formApi: mountedFormApi,
      collectionName: 'entries',
      mapFieldErrors: mapTestFieldErrors,
      submittedEntryIds: ['row-1'],
      currentEntries: [{ clientId: 'row-1', productVariant: { id: 10 } }],
      fallbackMessage: 'Fallback error',
    });

    expect(result.formError).toBeUndefined();
    expect(result.fields).toEqual({
      supplier: 'Select a supplier',
      entries: {
        cells: new Map([['row-1.quantity', 'Quantity must be greater than 0']]),
        rows: new Map(),
        collection: [],
      },
    });
  });

  it('promotes unmounted header errors and removed-row errors to formError', () => {
    const unmountedHeader = mapCollectionApiError({
      error: {
        status: 400,
        message: 'Bad Request',
        code: API_ERROR_CODES.VALIDATION_ERROR,
        details: {
          hiddenField: { code: 'SUPPLY_NUMBER_MUST_NOT_BE_BLANK' },
        },
      },
      formApi: mountedFormApi,
      collectionName: 'entries',
      mapFieldErrors: mapTestFieldErrors,
      submittedEntryIds: ['row-1'],
      currentEntries: [{ clientId: 'row-1', productVariant: { id: 10 } }],
      fallbackMessage: 'Fallback error',
    });

    expect(unmountedHeader).toEqual({
      fields: {},
      formError: 'Supply number is required',
    });

    const removedRow = mapCollectionApiError({
      error: {
        status: 400,
        message: 'Bad Request',
        code: API_ERROR_CODES.VALIDATION_ERROR,
        details: {
          'entries[0].quantity': { code: 'SUPPLY_ENTRY_QTY_MUST_BE_POSITIVE' },
        },
      },
      formApi: mountedFormApi,
      collectionName: 'entries',
      mapFieldErrors: mapTestFieldErrors,
      submittedEntryIds: ['removed-row'],
      currentEntries: [{ clientId: 'other-row', productVariant: { id: 10 } }],
      fallbackMessage: 'Fallback error',
    });

    expect(removedRow).toEqual({
      fields: {},
      formError: 'Please review your input and try again.',
    });
  });

  it('highlights duplicate entries inline and falls back to toast when none are mounted', () => {
    const duplicateEntry = {
      code: API_ERROR_CODES.SUPPLY_ENTRY_DUPLICATED_IN_REQUEST,
      field: 'productVariant',
      getKey: (entry: TestEntry) => entry.productVariant?.id,
      message: 'Duplicate product',
    };

    const inline = mapCollectionApiError({
      error: {
        status: 409,
        message: 'Conflict',
        code: API_ERROR_CODES.SUPPLY_ENTRY_DUPLICATED_IN_REQUEST,
      },
      formApi: mountedFormApi,
      collectionName: 'entries',
      mapFieldErrors: mapTestFieldErrors,
      submittedEntryIds: ['row-1', 'row-2', 'row-3'],
      currentEntries: [
        { clientId: 'row-1', productVariant: { id: 10 } },
        { clientId: 'row-2', productVariant: { id: 20 } },
        { clientId: 'row-3', productVariant: { id: 10 } },
      ],
      duplicateEntry,
      fallbackMessage: 'Fallback error',
    });

    expect(inline.formError).toBeUndefined();
    expect(inline.fields).toEqual({
      entries: {
        cells: new Map([
          ['row-1.productVariant', 'Duplicate product'],
          ['row-3.productVariant', 'Duplicate product'],
        ]),
        rows: new Map(),
        collection: [],
      },
    });

    const fallback = mapCollectionApiError({
      error: {
        status: 409,
        message: 'Conflict',
        code: API_ERROR_CODES.SUPPLY_ENTRY_DUPLICATED_IN_REQUEST,
      },
      formApi: mountedFormApi,
      collectionName: 'entries',
      mapFieldErrors: mapTestFieldErrors,
      submittedEntryIds: ['row-1', 'row-2'],
      currentEntries: [
        { clientId: 'row-1', productVariant: { id: 10 } },
        { clientId: 'row-2', productVariant: { id: 20 } },
      ],
      duplicateEntry,
      fallbackMessage: 'Fallback error',
    });

    expect(fallback).toEqual({
      fields: {},
      formError: 'Duplicate product',
    });
  });

  it('uses fallbackMessage when error.message is empty and no fields are mapped', () => {
    const result = mapCollectionApiError({
      error: {
        status: 500,
        message: '',
      },
      formApi: mountedFormApi,
      collectionName: 'entries',
      mapFieldErrors: mapTestFieldErrors,
      submittedEntryIds: ['row-1'],
      currentEntries: [{ clientId: 'row-1', productVariant: { id: 10 } }],
      fallbackMessage: 'Fallback error',
    });

    expect(result).toEqual({
      fields: {},
      formError: 'Fallback error',
    });
  });
});

describe('clearResolvedDuplicateCellErrors', () => {
  it('clears stale duplicate cell errors once the duplicate is resolved', () => {
    const onSubmit = createEntryErrors();
    onSubmit.cells.set('row-1.productVariant', 'Duplicate product');
    onSubmit.cells.set('row-2.productVariant', 'Duplicate product');
    let meta = {
      errorMap: { onSubmit },
    } as unknown as AnyFieldLikeMetaBase;

    const form = {
      state: {
        values: {
          entries: [{ clientId: 'row-1', productVariant: { id: 10 } }],
        },
      },
      getFieldMeta: () => meta,
      setFieldMeta: (
        _name: 'entries',
        update: (previous: typeof meta) => typeof meta
      ) => {
        meta = update(meta);
      },
    };

    clearResolvedDuplicateCellErrors({
      form,
      collectionName: 'entries',
      field: 'productVariant',
      getKey: (entry: TestEntry) => entry.productVariant?.id,
      message: 'Duplicate product',
    });

    expect(meta.errorMap.onSubmit).toBeUndefined();
  });
});
