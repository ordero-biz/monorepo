import { Button } from '@ordero/ui';
import { useState } from 'react';
import { ActivateProductVariantDialog } from './ActivateProductVariantDialog';
import type { ActivateProductVariantDialogTriggerProps } from './types';

export const ActivateProductVariantDialogTrigger = ({
  disabled = false,
  productId,
  variant,
}: ActivateProductVariantDialogTriggerProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        color="primary"
        disabled={disabled}
        onClick={() => setOpen(true)}
        size="s"
        title={
          disabled
            ? 'Activate the product first before activating variants'
            : undefined
        }
        type="button"
      >
        Activate
      </Button>

      <ActivateProductVariantDialog
        onOpenChange={setOpen}
        open={open}
        productId={productId}
        variant={variant}
      />
    </>
  );
};
