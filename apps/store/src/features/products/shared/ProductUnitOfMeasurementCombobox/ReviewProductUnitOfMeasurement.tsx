import { Alert, Button, Dialog, Skeleton, Typography } from '@ordero/ui';
import { SquareArrowOutUpRight } from 'lucide-react';
import { UnitOfMeasurementStatusChip } from '@/features/units-of-measurement';
import { getUnitOfMeasurementDetailRoute } from '@/lib/client/routes';
import { UNIT_OF_MEASUREMENT_STATUS } from '@/lib/domain/units-of-measurement/constants';
import { getUnitOfMeasurementLabel } from '@/lib/domain/units-of-measurement/utils';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import { useReviewProductUnitOfMeasurement } from './hooks/useReviewProductUnitOfMeasurement';
import type { ReviewProductUnitOfMeasurementProps } from './types';

export const ReviewProductUnitOfMeasurement = ({
  unitOfMeasurement,
  onSelect,
  onBusyChange,
}: ReviewProductUnitOfMeasurementProps) => {
  const { unitOfMeasurementQuery, activateUnitOfMeasurement } =
    useReviewProductUnitOfMeasurement(unitOfMeasurement.id);
  const currentUnit = unitOfMeasurementQuery.data;
  const isActive = currentUnit?.status === UNIT_OF_MEASUREMENT_STATUS.ACTIVE;
  const isDraft = currentUnit?.status === UNIT_OF_MEASUREMENT_STATUS.DRAFT;
  const isUnsupportedStatus = Boolean(currentUnit && !isActive && !isDraft);
  const canSelect =
    !unitOfMeasurementQuery.isFetching &&
    !unitOfMeasurementQuery.isError &&
    isActive;
  const canActivate =
    !unitOfMeasurementQuery.isFetching &&
    !unitOfMeasurementQuery.isError &&
    isDraft;

  const activateAndSelect = async () => {
    onBusyChange(true);
    try {
      const activatedUnit = await activateUnitOfMeasurement.mutateAsync();
      onSelect({
        id: activatedUnit.id,
        name: activatedUnit.name,
        symbol: activatedUnit.symbol,
        status: activatedUnit.status,
      });
    } catch {
      // Keep the review open so the user can retry.
    } finally {
      onBusyChange(false);
    }
  };

  const handleSelectUnit = async () => {
    if (canSelect && currentUnit) {
      onSelect({
        id: currentUnit.id,
        name: currentUnit.name,
        symbol: currentUnit.symbol,
        status: currentUnit.status,
      });
    } else if (canActivate) {
      await activateAndSelect();
    }
  };

  const handleRetryUnit = () => {
    return unitOfMeasurementQuery.refetch();
  };

  return (
    <>
      <Dialog.Header>
        <Dialog.Title>
          {isActive
            ? 'Select unit of measurement'
            : 'Activate unit of measurement?'}
        </Dialog.Title>
      </Dialog.Header>
      <Dialog.Content scrollable>
        <div className="flex flex-col gap-[var(--space-2)]">
          {unitOfMeasurementQuery.isFetching && (
            <output className="sr-only">
              Loading unit of measurement details
            </output>
          )}
          <section
            aria-label="Unit of measurement details"
            aria-busy={unitOfMeasurementQuery.isFetching}
            className="grid min-h-[var(--space-7)] items-center sm:min-h-[var(--space-3)]"
          >
            {!currentUnit && !unitOfMeasurementQuery.isError ? (
              <div className="flex w-full flex-wrap items-center gap-[var(--space-1)]">
                <Skeleton>
                  <span className="break-words font-semibold">
                    {getUnitOfMeasurementLabel(unitOfMeasurement)}
                  </span>
                </Skeleton>
                <Skeleton>
                  <UnitOfMeasurementStatusChip
                    status={UNIT_OF_MEASUREMENT_STATUS.DRAFT}
                  />
                </Skeleton>
              </div>
            ) : unitOfMeasurementQuery.isError ? (
              <Alert
                action={
                  <Button
                    color="inherit"
                    disabled={unitOfMeasurementQuery.isFetching}
                    onClick={handleRetryUnit}
                    size="s"
                    type="button"
                    variant="text"
                  >
                    Try again
                  </Button>
                }
                severity="error"
              >
                {getApiErrorMessage(unitOfMeasurementQuery.error)}
              </Alert>
            ) : currentUnit ? (
              <div className="flex flex-wrap items-center gap-[var(--space-1)]">
                <span className="min-w-0 break-words font-semibold">
                  {getUnitOfMeasurementLabel(currentUnit)}
                </span>
                {currentUnit.status === UNIT_OF_MEASUREMENT_STATUS.DRAFT && (
                  <UnitOfMeasurementStatusChip status={currentUnit.status} />
                )}
              </div>
            ) : null}
          </section>
          <div className="flex flex-col gap-[var(--space-2)]">
            <Dialog.Description>
              {isActive
                ? 'This unit of measurement is active and can be selected.'
                : 'Activate this unit of measurement to use it for this product.'}
            </Dialog.Description>
            <Alert
              icon={false}
              severity="neutral"
              title={
                isActive
                  ? 'Its name can no longer be edited.'
                  : 'You won’t be able to edit its name afterward.'
              }
            >
              Activation is permanent across your catalog, even if you discard
              your changes. Symbol and comment remain editable.
            </Alert>
          </div>
          {!unitOfMeasurementQuery.isError && isUnsupportedStatus && (
            <Alert role="alert" severity="warning">
              This unit of measurement cannot be activated or selected here.
              Check its full details before continuing.
            </Alert>
          )}
          <Typography variant="body2">
            <a
              className="inline-flex items-center gap-[var(--space-0-5)] text-primary underline"
              href={getUnitOfMeasurementDetailRoute(unitOfMeasurement.id)}
              target="_blank"
              rel="noopener noreferrer"
            >
              View unit of measurement details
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
        closeDisabled={activateUnitOfMeasurement.isPending}
      >
        <Button
          color="primary"
          disabled={
            activateUnitOfMeasurement.isPending || (!canSelect && !canActivate)
          }
          onClick={handleSelectUnit}
          type="button"
        >
          {activateUnitOfMeasurement.isPending
            ? 'Activating...'
            : isActive
              ? 'Select unit'
              : 'Activate and select'}
        </Button>
      </Dialog.Footer>
    </>
  );
};
