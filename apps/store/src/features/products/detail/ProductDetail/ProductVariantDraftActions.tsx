import { Menu, Typography } from '@ordero/ui';
import { EllipsisVertical, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ActivateProductVariantDialogTrigger } from './ActivateProductVariantDialogTrigger';
import { DeleteProductVariantDialog } from './DeleteProductVariantDialog';
import type { ProductVariantDraftActionsProps } from './types';

export const ProductVariantDraftActions = ({
  actionsTriggerId,
  isEditing,
  isProductDraft,
  onEdit,
  onVariantDeleted,
  productId,
  variant,
}: ProductVariantDraftActionsProps) => {
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  return (
    <div className="flex min-h-[var(--button-sm-height)] shrink-0 flex-wrap items-center gap-[var(--space-1)]">
      {isEditing ? (
        <Typography color="text-secondary" variant="body2">
          Editing
        </Typography>
      ) : (
        <>
          <ActivateProductVariantDialogTrigger
            key={`activate-${variant.id}`}
            disabled={isProductDraft}
            productId={productId}
            variant={variant}
          />

          <Menu.Root>
            <Menu.Trigger
              aria-label={`Actions for ${variant.name}`}
              appearance="iconButton"
              id={actionsTriggerId}
              size="s"
              title={`Actions for ${variant.name}`}
            >
              <EllipsisVertical aria-hidden="true" />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner align="end">
                <Menu.Popup>
                  <Menu.Item onClick={onEdit}>
                    <Pencil
                      aria-hidden="true"
                      className="size-[var(--icon-button-xs-icon)]"
                    />
                    Edit variant
                  </Menu.Item>
                  <Menu.Item
                    color="error"
                    onClick={() => setIsDeleteDialogOpen(true)}
                  >
                    <Trash2
                      aria-hidden="true"
                      className="size-[var(--icon-button-xs-icon)]"
                    />
                    Delete variant
                  </Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>

          <DeleteProductVariantDialog
            key={`delete-${variant.id}`}
            onDeleted={onVariantDeleted}
            onOpenChange={setIsDeleteDialogOpen}
            open={isDeleteDialogOpen}
            productId={productId}
            variant={variant}
          />
        </>
      )}
    </div>
  );
};
