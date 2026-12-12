'use client';

import { PageHeader, Typography } from '@ordero/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { clientRoutes } from '@/lib/client/routes';
import { AppBreadcrumbs } from '@/lib/components/AppBreadcrumbs';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import { useRestoreFocus } from '@/lib/hooks/accessibility/useRestoreFocus';
import { lossesQueryKeys } from '@/lib/query/losses/lossesQueryKeys';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import { lossesRootBreadcrumb } from '../../shared/breadcrumbs';
import {
  LossEditorForm,
  useWarehouseChange,
  WarehouseChangeDialog,
} from '../../shared/LossEditorForm';
import { useCreateLossForm } from './hooks/useCreateLossForm';

export const CreateLoss = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { form, submit, pendingIntent } = useCreateLossForm({
    onCreated: async (loss) => {
      queryClient.setQueryData(lossesQueryKeys.detail(loss.id), loss);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: lossesQueryKeys.list }),
        loss.status === LOSS_STATUS.COMPLETED
          ? Promise.all([
              queryClient.invalidateQueries({
                queryKey: warehousesQueryKeys.stock(loss.warehouse.id),
              }),
              queryClient.invalidateQueries({
                queryKey: warehousesQueryKeys.detail(loss.warehouse.id),
              }),
            ])
          : undefined,
      ]);

      // TODO: replace with router.replace(getLossDetailRoute(loss.id))
      // once the loss detail page exists, as CreateSurplus does.
      router.replace(clientRoutes.losses);
    },
  });

  const warehouseChange = useWarehouseChange(form);
  // The change dialog has no trigger, so return focus to the selector when it closes.
  const warehouseRef = useRestoreFocus<HTMLInputElement>(
    warehouseChange.pendingChange !== null
  );

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <PageHeader.Root>
        <PageHeader.Left>
          <div className="flex min-w-0 flex-col gap-[var(--space-0-5)]">
            <Typography variant="h5">Create loss</Typography>
            <AppBreadcrumbs
              items={[
                lossesRootBreadcrumb,
                {
                  id: 'current-loss',
                  label: 'New loss',
                },
              ]}
            />
          </div>
        </PageHeader.Left>
      </PageHeader.Root>

      <LossEditorForm
        form={form}
        onWarehouseChange={warehouseChange.requestChange}
        pendingIntent={pendingIntent}
        submit={submit}
        warehouseRef={warehouseRef}
      >
        <WarehouseChangeDialog
          onCancel={warehouseChange.cancelChange}
          onConfirm={warehouseChange.confirmChange}
          pendingChange={warehouseChange.pendingChange}
        />
      </LossEditorForm>
    </div>
  );
};
