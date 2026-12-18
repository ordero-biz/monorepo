import { Button } from '@ordero/ui';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { CreateProductVariantDialog } from './CreateProductVariantDialog';
import type { CreateProductVariantDialogTriggerProps } from './types';

export const CreateProductVariantDialogTrigger = ({
  onCreated,
  productId,
}: CreateProductVariantDialogTriggerProps) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        color="primary"
        onClick={() => setOpen(true)}
        size="s"
        startIcon={<Plus aria-hidden="true" />}
        type="button"
        variant="text"
      >
        Add variant
      </Button>

      <CreateProductVariantDialog
        onCreated={onCreated}
        onOpenChange={setOpen}
        open={open}
        productId={productId}
      />
    </>
  );
};
