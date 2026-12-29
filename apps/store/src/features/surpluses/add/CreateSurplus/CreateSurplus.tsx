'use client';

import { PageHeader, Typography } from '@ordero/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { getSurplusDetailRoute } from '@/lib/client/routes';
import { AppBreadcrumbs } from '@/lib/components/AppBreadcrumbs';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import { surplusesQueryKeys } from '@/lib/query/surpluses/surplusesQueryKeys';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import { surplusesRootBreadcrumb } from '../../shared/breadcrumbs';
import { SurplusEditorForm } from '../../shared/SurplusEditorForm';
import { useCreateSurplusForm } from './hooks/useCreateSurplusForm';

export const CreateSurplus = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { form, submit, pendingIntent, blurredFields } = useCreateSurplusForm({
    onCreated: async (surplus) => {
      queryClient.setQueryData(surplusesQueryKeys.detail(surplus.id), surplus);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.list }),
        surplus.status === SURPLUS_STATUS.COMPLETED
          ? Promise.all([
              queryClient.invalidateQueries({
                queryKey: warehousesQueryKeys.stock(surplus.warehouse.id),
              }),
              queryClient.invalidateQueries({
                queryKey: warehousesQueryKeys.detail(surplus.warehouse.id),
              }),
            ])
          : undefined,
      ]);

      router.replace(getSurplusDetailRoute(surplus.id));
    },
  });

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <PageHeader.Root>
        <PageHeader.Left>
          <div className="flex min-w-0 flex-col gap-[var(--space-0-5)]">
            <Typography variant="h5">Create surplus</Typography>
            <AppBreadcrumbs
              items={[
                surplusesRootBreadcrumb,
                {
                  id: 'current-surplus',
                  label: 'New surplus',
                },
              ]}
            />
          </div>
        </PageHeader.Left>
      </PageHeader.Root>

      <SurplusEditorForm
        blurredFields={blurredFields}
        form={form}
        pendingIntent={pendingIntent}
        submit={submit}
      />
    </div>
  );
};
