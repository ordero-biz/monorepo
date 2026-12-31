'use client';

import { Alert, Button, Card, Typography } from '@ordero/ui';
import { clientRoutes, getCategoryDetailRoute } from '@/lib/client/routes';
import { CATEGORY_STATUS } from '@/lib/domain/categories/constants';
import { useCategoryQuery } from '@/lib/hooks/categories/useCategoryQuery';
import { useReplaceFromPath } from '@/lib/hooks/useReplaceFromPath';
import { CategoryDetailChildren } from './CategoryDetailChildren';
import { CategoryDetailHeader } from './CategoryDetailHeader';
import { CategoryDetailInfo } from './CategoryDetailInfo';
import type { CategoryDetailProps } from './types';

export const CategoryDetail = ({ categoryId }: CategoryDetailProps) => {
  const replaceDeletedDetail = useReplaceFromPath(
    getCategoryDetailRoute(categoryId),
    clientRoutes.categories
  );
  const categoryQuery = useCategoryQuery(categoryId);

  if (categoryQuery.isPending) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <Typography color="text-secondary" variant="body2">
            Loading category...
          </Typography>
        </Card.Content>
      </Card.Root>
    );
  }

  if (categoryQuery.isError) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <div className="flex flex-col gap-[var(--space-2)]">
            <Typography variant="body2">
              We couldn&apos;t load this category right now.
            </Typography>
            <div>
              <Button
                color="inherit"
                onClick={() => categoryQuery.refetch()}
                size="s"
                type="button"
              >
                Retry
              </Button>
            </div>
          </div>
        </Card.Content>
      </Card.Root>
    );
  }

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <CategoryDetailHeader
        category={categoryQuery.data}
        onDeleted={replaceDeletedDetail}
      />
      {categoryQuery.data.status === CATEGORY_STATUS.DRAFT && (
        <Alert severity="neutral">
          <strong>Draft.</strong> This category cannot be assigned to products,
          and its child categories must remain Draft until you activate it.
        </Alert>
      )}
      <CategoryDetailInfo category={categoryQuery.data} />
      <CategoryDetailChildren categoryId={categoryId} />
    </div>
  );
};
