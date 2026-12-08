import { Chip } from '@ordero/ui';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductStatusChipProps } from './types';

const statusLabels = {
  [PRODUCT_STATUS.ACTIVE]: 'Active',
  [PRODUCT_STATUS.DRAFT]: 'Draft',
} as const;

export const ProductStatusChip = ({ status }: ProductStatusChipProps) => (
  <Chip
    color={status === PRODUCT_STATUS.ACTIVE ? 'primary' : 'warning'}
    size="s"
    variant="soft"
  >
    {statusLabels[status]}
  </Chip>
);
