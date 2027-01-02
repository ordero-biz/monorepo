import { Button, Dialog, Typography } from '@ordero/ui';
import type { WarehouseChangeDialogProps } from './types';

export const WarehouseChangeDialog = ({
  pendingChange,
  onCancel,
  onConfirm,
}: WarehouseChangeDialogProps) => (
  <Dialog.Root
    onOpenChange={(open) => {
      if (!open) onCancel();
    }}
    open={pendingChange !== null}
  >
    <Dialog.Portal>
      <Dialog.Backdrop />
      <Dialog.Viewport>
        <Dialog.Popup size="xs">
          {pendingChange ? (
            <WarehouseChangeContent
              onConfirm={onConfirm}
              pendingChange={pendingChange}
            />
          ) : null}
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Portal>
  </Dialog.Root>
);

const WarehouseChangeContent = ({
  pendingChange: { warehouse },
  onConfirm,
}: Pick<WarehouseChangeDialogProps, 'onConfirm'> & {
  pendingChange: NonNullable<WarehouseChangeDialogProps['pendingChange']>;
}) => (
  <>
    <Dialog.Header>
      <Dialog.Title>
        {warehouse ? 'Change warehouse?' : 'Clear warehouse?'}
      </Dialog.Title>
    </Dialog.Header>
    <Dialog.Content>
      <Typography variant="body1">
        {warehouse
          ? `Switching to ${warehouse.name} will remove the products from this inventory count.`
          : 'Clearing the warehouse will remove the products from this inventory count.'}
      </Typography>
    </Dialog.Content>
    <Dialog.Footer closeButtonLabel="Cancel">
      <Button color="inherit" onClick={onConfirm} type="button">
        {warehouse ? 'Change and remove products' : 'Clear and remove products'}
      </Button>
    </Dialog.Footer>
  </>
);
