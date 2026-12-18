'use client';

import { useStore } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { FormConflictResolver } from '@/lib/components/FormConflictResolver';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { useRestoreFocus } from '@/lib/hooks/accessibility/useRestoreFocus';
import { lossesQueryKeys } from '@/lib/query/losses/lossesQueryKeys';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import {
  getLossFormDefaults,
  LossEditorForm,
  useWarehouseChange,
  WarehouseChangeDialog,
} from '../../shared/LossEditorForm';
import { LossReadOnly } from '../LossReadOnly';
import { lossConflictPolicy } from './conflictPolicy';
import { useUpdateLossForm } from './hooks/useUpdateLossForm';
import { LossDetailHeader } from './LossDetailHeader';
import type { UpdateLossProps } from './types';

export const UpdateLoss = ({ loss, onDeleted }: UpdateLossProps) => {
  const queryClient = useQueryClient();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  // The PATCH baseline and expected version must advance together, only after
  // a successful save or an accepted refresh of the editor.
  const [baseline, setBaseline] = useState(loss);
  const { form, submit, pendingIntent } = useUpdateLossForm({
    loss: baseline,
    onUpdated: async (updatedLoss) => {
      await queryClient.cancelQueries({
        queryKey: lossesQueryKeys.detail(updatedLoss.id),
      });
      queryClient.setQueryData<LossDetails>(
        lossesQueryKeys.detail(updatedLoss.id),
        (cachedLoss) =>
          cachedLoss && cachedLoss.version > updatedLoss.version
            ? cachedLoss
            : updatedLoss
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: lossesQueryKeys.list }),
        updatedLoss.status === LOSS_STATUS.COMPLETED
          ? Promise.all([
              queryClient.invalidateQueries({
                queryKey: warehousesQueryKeys.stock(updatedLoss.warehouse.id),
              }),
              queryClient.invalidateQueries({
                queryKey: warehousesQueryKeys.detail(updatedLoss.warehouse.id),
              }),
            ])
          : undefined,
      ]);
      form.reset(getLossFormDefaults(updatedLoss));
      setBaseline(updatedLoss);
    },
    onVersionConflict: () =>
      queryClient.invalidateQueries({
        queryKey: lossesQueryKeys.detail(loss.id),
        exact: true,
      }),
  });
  const isPristine = useStore(form.store, (state) => state.isPristine);

  const warehouseChange = useWarehouseChange(form);
  const warehouseRef = useRestoreFocus<HTMLInputElement>(
    warehouseChange.pendingChange !== null
  );

  if (baseline.status === LOSS_STATUS.COMPLETED) {
    const completedLoss =
      loss.status === LOSS_STATUS.COMPLETED && loss.version >= baseline.version
        ? loss
        : baseline;

    return <LossReadOnly loss={completedLoss} />;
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
      latest={loss}
      onBaselineChange={setBaseline}
      policy={lossConflictPolicy}
    >
      <div className="flex flex-col gap-[var(--space-2)]">
        <LossDetailHeader
          isDeleteDialogOpen={isDeleteDialogOpen}
          isSubmitting={pendingIntent !== null}
          loss={baseline}
          onDeleteDialogOpenChange={setIsDeleteDialogOpen}
          onDeleted={onDeleted}
        />
        <LossEditorForm
          form={form}
          onWarehouseChange={warehouseChange.requestChange}
          pendingIntent={pendingIntent}
          submit={submit}
          submitDisabled={isDeleteDialogOpen}
          warehouseRef={warehouseRef}
        >
          <WarehouseChangeDialog
            onCancel={warehouseChange.cancelChange}
            onConfirm={warehouseChange.confirmChange}
            pendingChange={warehouseChange.pendingChange}
          />
        </LossEditorForm>
      </div>
    </FormConflictResolver.Provider>
  );
};
