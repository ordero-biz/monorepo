import { useSelector } from '@tanstack/react-store';
import { memo, type ReactNode } from 'react';
import type {
  CollectionCellProps,
  CollectionControlProps,
  CollectionRow,
  EditableKey,
  EditorState,
  ErrorChannels,
} from './types';
import { canRevealCell } from './utils/collectionBlur';
import { entryMessage } from './utils/collectionErrors';

// Bind selectors once at module scope so updates never replace a focused component.
export const createCollectionCells = <
  State extends EditorState,
  Row extends CollectionRow,
>({
  name,
  selectEntries,
  selectErrors,
}: {
  name: string;
  selectEntries: (state: State) => readonly Row[];
  selectErrors: (state: State) => ErrorChannels | undefined;
}) => {
  type CellProps = CollectionCellProps<State, Row> & {
    index: number;
    clientId: string;
  };
  const createEntryCell = <K extends EditableKey<Row>>(
    field: K,
    render: (props: CollectionControlProps<Row[K]>) => ReactNode
  ) => {
    const CollectionCell = ({
      store,
      onEdit,
      index,
      clientId,
      blurredFields,
    }: CellProps) => {
      const key = `${clientId}.${field}`;
      const reveal = useSelector(blurredFields, (state) =>
        canRevealCell(state, clientId, key)
      );
      const value = useSelector(store, (state) => {
        const entry = selectEntries(state)[index];
        return entry?.[field];
      });
      const disabled = useSelector(store, (state) => state.isSubmitting);
      const errorText = useSelector(store, (state) => {
        if (!(reveal ?? state.submissionAttempts)) return undefined;
        return entryMessage(selectErrors(state), key);
      });
      return render({
        index,
        name: `${name}[${index}].${field}`,
        value,
        disabled,
        errorText,
        onBlur: () => blurredFields.actions.mark(key),
        onValueChange: (next) =>
          onEdit({ clientId, index, field, value: next }),
      });
    };
    return memo(CollectionCell);
  };

  return createEntryCell;
};
