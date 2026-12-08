import { Alert, Button, Dialog, Skeleton, Typography } from '@ordero/ui';
import { SquareArrowOutUpRight } from 'lucide-react';
import { WarehouseStatusChip } from '@/features/warehouses/shared/WarehouseStatusChip';
import { getWarehouseDetailRoute } from '@/lib/client/routes';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import { useReviewTransferWarehouse } from './hooks/useReviewTransferWarehouse';
import type { ReviewTransferWarehouseProps } from './types';

export const ReviewTransferWarehouse = ({
  onBusyChange,
  onSelect,
  warehouse,
}: ReviewTransferWarehouseProps) => {
  const { warehouseQuery, activateWarehouse } = useReviewTransferWarehouse(
    warehouse.id
  );
  const currentWarehouse = warehouseQuery.data;
  const displayWarehouse = currentWarehouse ?? warehouse;
  const isActive = currentWarehouse?.status === WAREHOUSE_STATUS.ACTIVE;
  const canSelect =
    !warehouseQuery.isFetching && !warehouseQuery.isError && isActive;
  const canActivate =
    !warehouseQuery.isFetching &&
    !warehouseQuery.isError &&
    currentWarehouse?.status === WAREHOUSE_STATUS.DRAFT;

  const activateAndSelect = async () => {
    onBusyChange(true);
    try {
      const activatedWarehouse = await activateWarehouse.mutateAsync();
      onSelect(activatedWarehouse);
    } catch {
      // Keep the review open so the user can retry.
    } finally {
      onBusyChange(false);
    }
  };

  const handleSelect = async () => {
    if (canSelect && currentWarehouse) {
      onSelect(currentWarehouse);
    } else if (canActivate) {
      await activateAndSelect();
    }
  };

  return (
    <>
      <Dialog.Header>
        <Dialog.Title>
          {isActive ? 'Select warehouse' : 'Activate warehouse?'}
        </Dialog.Title>
      </Dialog.Header>
      <Dialog.Content scrollable>
        <div className="flex flex-col gap-[var(--space-2)]">
          {warehouseQuery.isFetching ? (
            <output className="sr-only">Loading warehouse details</output>
          ) : null}
          <section
            aria-busy={warehouseQuery.isFetching}
            aria-label="Warehouse details"
            className="grid min-h-[var(--space-7)] items-center sm:min-h-[var(--space-3)]"
          >
            {warehouseQuery.isError ? (
              <Alert
                action={
                  <Button
                    color="inherit"
                    disabled={warehouseQuery.isFetching}
                    onClick={() => warehouseQuery.refetch()}
                    size="s"
                    type="button"
                    variant="text"
                  >
                    Try again
                  </Button>
                }
                severity="error"
              >
                {getApiErrorMessage(warehouseQuery.error)}
              </Alert>
            ) : (
              <div className="flex flex-wrap items-center gap-[var(--space-1)]">
                <Skeleton loading={!currentWarehouse}>
                  <span className="break-words font-semibold">
                    {displayWarehouse.name}
                  </span>
                </Skeleton>
                {displayWarehouse.status === WAREHOUSE_STATUS.DRAFT ? (
                  <Skeleton loading={!currentWarehouse}>
                    <WarehouseStatusChip status={displayWarehouse.status} />
                  </Skeleton>
                ) : null}
              </div>
            )}
          </section>
          <div className="flex flex-col gap-[var(--space-2)]">
            <Dialog.Description>
              {isActive
                ? 'This warehouse is active and can be selected.'
                : 'Activate this warehouse to use it for this transfer.'}
            </Dialog.Description>
            <Alert
              icon={false}
              severity="neutral"
              title={
                isActive
                  ? 'The warehouse name and status are locked.'
                  : 'Activating locks the warehouse name and status.'
              }
            >
              Activation is permanent, even if you cancel this transfer. You can
              still update the address and comments.
            </Alert>
          </div>
          <Typography variant="body2">
            <a
              className="inline-flex items-center gap-[var(--space-0-5)] text-primary underline"
              href={getWarehouseDetailRoute(warehouse.id)}
              rel="noopener noreferrer"
              target="_blank"
            >
              View warehouse details
              <SquareArrowOutUpRight
                aria-hidden="true"
                className="size-[var(--space-2)] shrink-0"
              />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Typography>
        </div>
      </Dialog.Content>
      <Dialog.Footer
        closeButtonLabel="Cancel"
        closeDisabled={activateWarehouse.isPending}
      >
        <Button
          color="primary"
          disabled={activateWarehouse.isPending || (!canSelect && !canActivate)}
          onClick={handleSelect}
          type="button"
        >
          {activateWarehouse.isPending
            ? 'Activating...'
            : isActive
              ? 'Select warehouse'
              : 'Activate and select'}
        </Button>
      </Dialog.Footer>
    </>
  );
};
