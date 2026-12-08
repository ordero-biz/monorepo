import type { CategorySelection } from '@/lib/domain/categories/types';
import type { useCreateCategoryForm } from './hooks/useCreateCategoryForm';

export type CreateCategoryDialogProps = {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  parentCategory?: CategorySelection;
};

export type CreateCategoryDialogFormContentProps = {
  form: ReturnType<typeof useCreateCategoryForm>['form'];
  hideParentCategoryField?: boolean;
};
