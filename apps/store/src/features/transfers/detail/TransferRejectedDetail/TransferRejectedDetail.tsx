'use client';

import { useLocalization } from '@ordero/localization/react';
import { Alert, Chip, DataTable, Typography } from '@ordero/ui';
import { useMemo } from 'react';
import type { TransferEntry } from '@/lib/domain/transfers/types';
import { TransferRouteDetails } from '../TransferRouteDetails';
import { getColumns } from './columns';
import type { TransferRejectedDetailProps } from './types';

const getRowId = (entry: TransferEntry) => String(entry.id);

export const TransferRejectedDetail = ({
  transfer,
}: TransferRejectedDetailProps) => {
  const { formatNumber } = useLocalization();
  const columns = useMemo(() => getColumns({ formatNumber }), [formatNumber]);

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <Alert role="note" severity="neutral">
        <strong>Rejected.</strong> The products were not added to{' '}
        <strong>{transfer.destinationWarehouse.name}</strong> and are locked
        until received back at <strong>{transfer.sourceWarehouse.name}</strong>.
      </Alert>

      <div className="flex flex-col gap-[var(--space-3)]">
        <TransferRouteDetails transfer={transfer} />

        <div className="flex flex-col gap-[var(--space-2)]">
          <div className="flex items-center gap-[var(--space-1)]">
            <Typography variant="h6">Transfer entries</Typography>
            <Chip color="inherit" size="s" variant="soft">
              {formatNumber(transfer.transferEntries.length)}
            </Chip>
          </div>
          <DataTable
            ariaLabel="Transfer entries"
            columns={columns}
            data={transfer.transferEntries}
            emptyMessage="No products in this transfer."
            getRowId={getRowId}
          />
        </div>
      </div>
    </div>
  );
};
