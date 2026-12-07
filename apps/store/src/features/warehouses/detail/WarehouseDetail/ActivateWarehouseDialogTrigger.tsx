'use client';

import { Button } from '@ordero/ui';
import { useState } from 'react';
import { ActivateWarehouseDialog } from './ActivateWarehouseDialog';
import type { ActivateWarehouseDialogTriggerProps } from './types';

export const ActivateWarehouseDialogTrigger = ({
  warehouse,
}: ActivateWarehouseDialogTriggerProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        color="primary"
        onClick={() => setOpen(true)}
        size="m"
        type="button"
      >
        Activate
      </Button>
      <ActivateWarehouseDialog
        onOpenChange={setOpen}
        open={open}
        warehouse={warehouse}
      />
    </>
  );
};
