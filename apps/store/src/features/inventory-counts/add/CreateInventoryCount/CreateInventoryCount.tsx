'use client';

import { PageHeader, Typography } from '@ordero/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { clientRoutes } from '@/lib/client/routes';
import { AppBreadcrumbs } from '@/lib/components/AppBreadcrumbs';
import { useRestoreFocus } from '@/lib/hooks/accessibility/useRestoreFocus';
import { inventoryCountsQueryKeys } from '@/lib/query/inventory-counts/inventoryCountsQueryKeys';
import { inventoryCountsRootBreadcrumb } from '../../shared/breadcrumbs';
import {
  InventoryCountEditorForm,
  useWarehouseChange,
  WarehouseChangeDialog,
} from '../../shared/InventoryCountEditorForm';
import { useCreateInventoryCountForm } from './hooks/useCreateInventoryCountForm';

export const CreateInventoryCount = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { form, submit, blurredFields } = useCreateInventoryCountForm({
    onCreated: async () => {
      await queryClient.invalidateQueries({
        queryKey: inventoryCountsQueryKeys.list,
      });

      router.replace(clientRoutes.inventoryCounts);
    },
  });

  const warehouseChange = useWarehouseChange(form, blurredFields);
  // The change dialog has no trigger, so return focus to the selector when it closes.
  const warehouseRef = useRestoreFocus<HTMLInputElement>(
    warehouseChange.pendingChange !== null
  );

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <PageHeader.Root>
        <PageHeader.Left>
          <div className="flex min-w-0 flex-col gap-[var(--space-0-5)]">
            <Typography variant="h5">Create inventory count</Typography>
            <AppBreadcrumbs
              items={[
                inventoryCountsRootBreadcrumb,
                {
                  id: 'current-inventory-count',
                  label: 'New inventory count',
                },
              ]}
            />
          </div>
        </PageHeader.Left>
      </PageHeader.Root>

      <InventoryCountEditorForm
        blurredFields={blurredFields}
        form={form}
        onWarehouseChange={warehouseChange.requestChange}
        submit={submit}
        warehouseRef={warehouseRef}
      >
        <WarehouseChangeDialog
          onCancel={warehouseChange.cancelChange}
          onConfirm={warehouseChange.confirmChange}
          pendingChange={warehouseChange.pendingChange}
        />
      </InventoryCountEditorForm>
    </div>
  );
};
