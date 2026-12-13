'use client';

import { useStore } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { FormConflictResolver } from '@/lib/components/FormConflictResolver';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { surplusesQueryKeys } from '@/lib/query/surpluses/surplusesQueryKeys';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import {
  getSurplusFormDefaults,
  SurplusEditorForm,
} from '../../shared/SurplusEditorForm';
import { SurplusReadOnly } from '../SurplusReadOnly';
import { surplusConflictPolicy } from './conflictPolicy';
import { useUpdateSurplusForm } from './hooks/useUpdateSurplusForm';
import { SurplusDetailHeader } from './SurplusDetailHeader';
import type { UpdateSurplusProps } from './types';

export const UpdateSurplus = ({ surplus, onDeleted }: UpdateSurplusProps) => {
  const queryClient = useQueryClient();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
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
        <SurplusDetailHeader
          isDeleteDialogOpen={isDeleteDialogOpen}
          isSubmitting={pendingIntent !== null}
          onDeleteDialogOpenChange={setIsDeleteDialogOpen}
          onDeleted={onDeleted}
          surplus={baseline}
        />
        <SurplusEditorForm
          form={form}
          pendingIntent={pendingIntent}
          submit={submit}
          submitDisabled={isDeleteDialogOpen}
        />
      </div>
    </FormConflictResolver.Provider>
  );
};
