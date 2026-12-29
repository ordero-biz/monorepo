'use client';

import { Alert, Button, Card, Typography } from '@ordero/ui';
import {
  clientRoutes,
  getUnitOfMeasurementDetailRoute,
} from '@/lib/client/routes';
import { UNIT_OF_MEASUREMENT_STATUS } from '@/lib/domain/units-of-measurement/constants';
import { useUnitOfMeasurementQuery } from '@/lib/hooks/units-of-measurement/useUnitOfMeasurementQuery';
import { useReplaceFromPath } from '@/lib/hooks/useReplaceFromPath';
import type { UnitOfMeasurementDetailProps } from './types';
import { UnitOfMeasurementDetailHeader } from './UnitOfMeasurementDetailHeader';
import { UnitOfMeasurementDetailInfo } from './UnitOfMeasurementDetailInfo';

export const UnitOfMeasurementDetail = ({
  unitOfMeasurementId,
}: UnitOfMeasurementDetailProps) => {
  const replaceDeletedDetail = useReplaceFromPath(
    getUnitOfMeasurementDetailRoute(unitOfMeasurementId),
    clientRoutes.unitsOfMeasurement
  );
  const unitOfMeasurementQuery = useUnitOfMeasurementQuery(unitOfMeasurementId);

  if (unitOfMeasurementQuery.isPending) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <Typography color="text-secondary" variant="body2">
            Loading unit of measurement...
          </Typography>
        </Card.Content>
      </Card.Root>
    );
  }

  if (unitOfMeasurementQuery.isError) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <div className="flex flex-col gap-[var(--space-2)]">
            <Typography variant="body2">
              We couldn&apos;t load this unit of measurement right now.
            </Typography>
            <div>
              <Button
                color="inherit"
                onClick={() => unitOfMeasurementQuery.refetch()}
                size="s"
                type="button"
              >
                Retry
              </Button>
            </div>
          </div>
        </Card.Content>
      </Card.Root>
    );
  }

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <UnitOfMeasurementDetailHeader
        onDeleted={replaceDeletedDetail}
        unitOfMeasurement={unitOfMeasurementQuery.data}
      />
      {unitOfMeasurementQuery.data.status ===
      UNIT_OF_MEASUREMENT_STATUS.DRAFT ? (
        <Alert severity="neutral">
          <strong>Draft.</strong> This unit of measurement is editable and
          cannot be used in inventory documents until you activate it.
        </Alert>
      ) : null}
      <UnitOfMeasurementDetailInfo
        unitOfMeasurement={unitOfMeasurementQuery.data}
      />
    </div>
  );
};
