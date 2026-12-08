'use client';

import { Dialog } from '@ordero/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { categoriesQueryKeys } from '@/lib/query/categories/categoriesQueryKeys';
import { CreateCategoryDialogFormContent } from './CreateCategoryDialogFormContent';
import { createCategoryDefaultValues } from './constants';
import { useCreateCategoryForm } from './hooks/useCreateCategoryForm';
import type { CreateCategoryDialogProps } from './types';
import type { CreateCategoryFormValues } from './utils/validations';

export const CreateCategoryDialog = ({
  onOpenChange,
  open,
  parentCategory,
}: CreateCategoryDialogProps) => {
  const queryClient = useQueryClient();
  const defaultValues = useMemo<CreateCategoryFormValues>(
    () => ({
      ...createCategoryDefaultValues,
      parentCategory: parentCategory
        ? {
            id: parentCategory.id,
            name: parentCategory.name,
            status: parentCategory.status,
          }
        : null,
    }),
    [parentCategory]
  );
  const { form } = useCreateCategoryForm({
    defaultValues,
    onCreated: async (createdCategory) => {
      onOpenChange(false);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: categoriesQueryKeys.list,
        }),
        ...(createdCategory.parentCategory
          ? [
              queryClient.invalidateQueries({
                queryKey: categoriesQueryKeys.children(
                  createdCategory.parentCategory.id
                ),
              }),
            ]
          : []),
      ]);
    },
  });

  useEffect(() => {
    if (!open) {
      form.reset(defaultValues);
    }
  }, [defaultValues, form, open]);

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);

    if (!nextOpen) {
      form.reset(defaultValues);
    }
  };

  return (
    <Dialog.Root onOpenChange={handleOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Viewport>
          <Dialog.Popup size="xs">
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                form.handleSubmit();
              }}
            >
              <Dialog.Header>
                <Dialog.Title>
                  {parentCategory
                    ? `Add new child category for ${parentCategory.name}`
                    : 'Add new category'}
                </Dialog.Title>
              </Dialog.Header>

              <CreateCategoryDialogFormContent
                form={form}
                hideParentCategoryField={Boolean(parentCategory)}
              />
            </form>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
