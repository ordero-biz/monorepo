import type { useSelector } from '@tanstack/react-store';
import type { RefObject } from 'react';
import type { ProductVariantSelection } from '@/lib/domain/products/types';
import type { UnitOfMeasurementSelection } from '@/lib/domain/units-of-measurement/types';
import type { EntryBlurStore } from './entryBlur';

// The table observes identity and labels. Cell subscriptions own the other values.
export type ProductRow = {
  clientId: string;
  productVariant: ProductVariantSelection | null;
};

export type ProductEntry = ProductRow & {
  unitOfMeasurement: UnitOfMeasurementSelection | null;
  quantity: number | undefined;
  comment: string;
};

export type PriceKey = 'unitPrice' | 'unitCost';
export type EntryField<Price extends PriceKey> =
  | 'productVariant'
  | 'unitOfMeasurement'
  | 'quantity'
  | Price;
export type EditableKey<Price extends PriceKey> = EntryField<Price> | 'comment';
export type CellValues = ProductEntry & {
  unitPrice?: number;
  unitCost?: number;
};
export type EntryEdit<K extends keyof CellValues> = {
  clientId: string;
  index: number;
  field: K;
  value: CellValues[K];
};

export type ErrorChannels = { onChange?: unknown; onSubmit?: unknown };
export type EditorState = { isSubmitting: boolean; submissionAttempts: number };
type Source<State> = Parameters<typeof useSelector<State>>[0];

export type EntryControlProps<T> = {
  index: number;
  name: string;
  disabled: boolean;
  errorText?: string;
  value: T;
  onBlur: () => void;
  onValueChange: (value: T) => void;
};

export type ColumnArgs<State, Price extends PriceKey> = {
  store: Source<State>;
  blurredFields: EntryBlurStore;
  onEdit: <K extends EditableKey<Price>>(edit: EntryEdit<K>) => void;
  onDeleteEntry: (id: string) => Promise<void>;
};

export type EntryErrorSummaryProps<State> = {
  store: Source<State>;
  selectErrors: (state: State) => ErrorChannels | undefined;
  entries: ProductRow[];
  disabled: boolean;
  pinRow: (id: string) => void;
  bodyRef: RefObject<HTMLTableSectionElement | null>;
};
