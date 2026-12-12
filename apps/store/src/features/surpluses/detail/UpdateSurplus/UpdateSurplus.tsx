'use client';

import { PageHeader, Typography } from '@ordero/ui';
import { useStore } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { AppBreadcrumbs } from '@/lib/components/AppBreadcrumbs';
import { FormConflictResolver } from '@/lib/components/FormConflictResolver';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { surplusesQueryKeys } from '@/lib/query/surpluses/surplusesQueryKeys';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import { surplusesRootBreadcrumb } from '../../shared/breadcrumbs';
import {
  getSurplusFormDefaults,
  SurplusEditorForm,
} from '../../shared/SurplusEditorForm';
import { SurplusStatusChip } from '../../shared/SurplusStatusChip';
import { SurplusReadOnly } from '../SurplusReadOnly';
import { surplusConflictPolicy } from './conflictPolicy';
import { useUpdateSurplusForm } from './hooks/useUpdateSurplusForm';
import type { UpdateSurplusProps } from './types';

export const UpdateSurplus = ({ surplus }: UpdateSurplusProps) => {
  const queryClient = useQueryClient();
  // The PATCH baseline and expected version must advance together, only after
  // a successful save or an accepted refresh of the editor.
  const [baseline, setBaseline] = useState(surplus);
  const { form, submit, pendingIntent } = useUpdateSurplusForm({
    surplus: baseline,
    onUpdated: async (updatedSurplus) => {
      await queryClient.cancelQueries({
        queryKey: surplusesQueryKeys.detail(updatedSurplus.id),
      });
      queryClient.setQueryData<SurplusDetails>(
        surplusesQueryKeys.detail(updatedSurplus.id),
        (cachedSurplus) =>
          cachedSurplus && cachedSurplus.version > updatedSurplus.version
            ? cachedSurplus
            : updatedSurplus
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.list }),
        updatedSurplus.status === SURPLUS_STATUS.COMPLETED
          ? Promise.all([
              queryClient.invalidateQueries({
                queryKey: warehousesQueryKeys.stock(
                  updatedSurplus.warehouse.id
                ),
              }),
              queryClient.invalidateQueries({
                queryKey: warehousesQueryKeys.detail(
                  updatedSurplus.warehouse.id
                ),
              }),
            ])
          : undefined,
      ]);
      form.reset(getSurplusFormDefaults(updatedSurplus));
      setBaseline(updatedSurplus);
    },
    onVersionConflict: () =>
      queryClient.invalidateQueries({
        queryKey: surplusesQueryKeys.detail(surplus.id),
        exact: true,
      }),
  });
  const isPristine = useStore(form.store, (state) => state.isPristine);

  if (baseline.status === SURPLUS_STATUS.COMPLETED) {
    const completedSurplus =
      surplus.status === SURPLUS_STATUS.COMPLETED &&
      surplus.version >= baseline.version
        ? surplus
        : baseline;

    return <SurplusReadOnly surplus={completedSurplus} />;
  }

  return (
    <FormConflictResolver.Provider
      baseline={baseline}
      form={{
        isPristine,
        isSubmitting: pendingIntent !== null,
        getValues: () => form.state.values,
        reset: (defaults) => form.reset(defaults),
        setFieldValue: (field, value) => {
          form.setFieldValue(field, value, {
            dontRunListeners: true,
            dontValidate: true,
          });
        },
      }}
      latest={surplus}
      onBaselineChange={setBaseline}
      policy={surplusConflictPolicy}
    >
      <div className="flex flex-col gap-[var(--space-2)]">
        <PageHeader.Root>
          <PageHeader.Left>
            <div className="flex min-w-0 flex-col gap-[var(--space-0-5)]">
              <div className="flex min-w-0 items-center gap-[var(--space-1)]">
                <Typography variant="h5">
                  {baseline.surplusNumber || 'Surplus'}
                </Typography>
                <SurplusStatusChip status={baseline.status} />
              </div>
              <AppBreadcrumbs
                items={[
                  surplusesRootBreadcrumb,
                  {
                    id: 'current-surplus',
                    label: baseline.surplusNumber || 'Surplus',
                  },
                ]}
              />
            </div>
          </PageHeader.Left>
        </PageHeader.Root>
        <SurplusEditorForm
          form={form}
          pendingIntent={pendingIntent}
          submit={submit}
        />
      </div>
    </FormConflictResolver.Provider>
  );
};
