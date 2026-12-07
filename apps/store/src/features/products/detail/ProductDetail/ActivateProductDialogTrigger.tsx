import { Button } from '@ordero/ui';
import { useState } from 'react';
import { ActivateProductDialog } from './ActivateProductDialog';
import type { ActivateProductDialogTriggerProps } from './types';

export const ActivateProductDialogTrigger = ({
  product,
}: ActivateProductDialogTriggerProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        color="primary"
        onClick={() => setOpen(true)}
        size="s"
        type="button"
      >
        Activate
      </Button>

      <ActivateProductDialog
        onOpenChange={setOpen}
        open={open}
        product={product}
      />
    </>
  );
};
