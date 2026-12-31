import { Menu } from '@ordero/ui';
import { useSelector } from '@tanstack/react-store';
import { EllipsisVertical, Trash2 } from 'lucide-react';
import type { EditorState, Source } from './types';
export const CollectionRowActions = <State extends EditorState>({
  store,
  label,
  onDelete,
  selectDeleteDisabled,
}: {
  store: Source<State>;
  label: string;
  onDelete: () => void;
  selectDeleteDisabled: (state: State) => boolean;
}) => {
  const disabled = useSelector(store, (state) => state.isSubmitting);
  const deleteDisabled = useSelector(store, selectDeleteDisabled);
  return (
    <Menu.Root>
      <Menu.Trigger
        disabled={disabled}
        aria-label={`Actions for ${label}`}
        appearance="iconButton"
        size="xs"
      >
        <EllipsisVertical aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end">
          <Menu.Popup>
            <Menu.Item
              color="error"
              disabled={disabled || deleteDisabled}
              onClick={onDelete}
            >
              <Trash2
                aria-hidden="true"
                className="size-[var(--icon-button-xs-icon)]"
              />
              Delete
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
};
