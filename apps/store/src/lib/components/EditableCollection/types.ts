import type { useSelector } from '@tanstack/react-store';
import type { RefObject } from 'react';
import type { CollectionBlurStore } from './utils/collectionBlur';
export type CollectionRow = { clientId: string };
export type EditableKey<Row> = Exclude<Extract<keyof Row, string>, 'clientId'>;
export type CollectionEdit<Row, K extends EditableKey<Row>> = {
  clientId: string;
  index: number;
  field: K;
  value: Row[K];
};
export type ErrorChannels = { onChange?: unknown; onSubmit?: unknown };
export type EditorState = { isSubmitting: boolean; submissionAttempts: number };
export type Source<State> = Parameters<typeof useSelector<State>>[0];

export type CollectionControlProps<T> = {
  index: number;
  name: string;
  disabled: boolean;
  errorText?: string;
  value: T;
  onBlur: () => void;
  onValueChange: (value: T) => void;
};

export type CollectionCellProps<State, Row extends CollectionRow> = {
  store: Source<State>;
  blurredFields: CollectionBlurStore;
  onEdit: <K extends EditableKey<Row>>(edit: CollectionEdit<Row, K>) => void;
};
export type RecoveryOptions<State> = {
  blurredFields: CollectionBlurStore;
  handledAttempt: RefObject<number>;
  store: Source<State>;
  selectErrors: (state: State) => ErrorChannels | undefined;
  entries: readonly CollectionRow[];
  disabled: boolean;
  prerequisiteRef?: RefObject<HTMLElement | null>;
  scrollToRow?: (index: number) => void;
  revealInvalidCell?: (id: string) => () => HTMLElement | null;
  pinRow: (id: string) => void;
  bodyRef: RefObject<HTMLTableSectionElement | null>;
};
