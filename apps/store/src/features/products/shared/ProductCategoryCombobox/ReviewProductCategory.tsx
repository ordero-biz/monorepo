import { Alert, Button, Chip, Dialog, Skeleton, Typography } from '@ordero/ui';
import { SquareArrowOutUpRight } from 'lucide-react';
import { getCategoryDetailRoute } from '@/lib/client/routes';
import { CATEGORY_STATUS } from '@/lib/domain/categories/constants';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import { useReviewProductCategory } from './hooks/useReviewProductCategory';
import type { ReviewProductCategoryProps } from './types';

export const ReviewProductCategory = ({
  category,
  onSelect,
  onBusyChange,
}: ReviewProductCategoryProps) => {
  const { categoryQuery, activateCategory } = useReviewProductCategory(
    category.id
  );
  const currentCategory = categoryQuery.data;
  const isActive = currentCategory?.status === CATEGORY_STATUS.ACTIVE;
  const canSelect =
    !categoryQuery.isFetching && !categoryQuery.isError && isActive;
  const canActivate =
    !categoryQuery.isFetching &&
    !categoryQuery.isError &&
    currentCategory?.status === CATEGORY_STATUS.DRAFT;

  const activateAndSelect = async () => {
    onBusyChange(true);
    try {
      const activatedCategory = await activateCategory.mutateAsync();
      onSelect(activatedCategory);
    } catch {
      // Keep the review open; the mutation error is displayed below.
    } finally {
      onBusyChange(false);
    }
  };

  const handleSelectCategory = async () => {
    if (canSelect && currentCategory) {
      onSelect(currentCategory);
    } else if (canActivate) {
      await activateAndSelect();
    }
  };

  const handleRetryCategory = () => {
    return categoryQuery.refetch();
  };

  return (
    <>
      <Dialog.Header>
        <Dialog.Title>
          {isActive ? 'Select category' : 'Activate category?'}
        </Dialog.Title>
      </Dialog.Header>
      <Dialog.Content scrollable>
        <div className="flex flex-col gap-[var(--space-2)]">
          {categoryQuery.isFetching ? (
            <output className="sr-only">Loading category details</output>
          ) : null}
          <section
            aria-label="Category details"
            aria-busy={categoryQuery.isFetching}
            className="flex min-h-[var(--space-7)] items-center sm:min-h-[var(--space-3)]"
          >
            {!currentCategory && !categoryQuery.isError ? (
              <div className="flex w-full flex-wrap items-center gap-[var(--space-1)]">
                <Skeleton width="25%" />
                <Skeleton>
                  <span className="break-words font-semibold">
                    {category.name}
                  </span>
                </Skeleton>
                <Skeleton>
                  <Chip size="s" variant="soft">
                    Draft
                  </Chip>
                </Skeleton>
              </div>
            ) : categoryQuery.isError ? (
              <Alert
                action={
                  <Button
                    color="inherit"
                    disabled={categoryQuery.isFetching}
                    onClick={handleRetryCategory}
                    size="s"
                    type="button"
                    variant="text"
                  >
                    Try again
                  </Button>
                }
                severity="error"
              >
                {getApiErrorMessage(categoryQuery.error)}
              </Alert>
            ) : currentCategory ? (
              <div className="flex flex-wrap items-center gap-[var(--space-1)]">
                <ol
                  aria-label="Category path"
                  className="flex min-w-0 flex-wrap items-baseline gap-[var(--space-0-5)] break-words"
                >
                  {currentCategory.parentCategory ? (
                    <li className="flex min-w-0 items-baseline gap-[var(--space-0-5)]">
                      <Typography variant="body2" color="text-secondary">
                        {currentCategory.parentCategory.name}
                      </Typography>
                      <span
                        aria-hidden="true"
                        className="text-muted-foreground"
                      >
                        ›
                      </span>
                    </li>
                  ) : null}
                  <li className="min-w-0 font-semibold">
                    {currentCategory.name}
                  </li>
                </ol>
                {currentCategory.status === CATEGORY_STATUS.DRAFT ? (
                  <Chip size="s" variant="soft">
                    Draft
                  </Chip>
                ) : null}
              </div>
            ) : null}
          </section>
          <div className="flex flex-col gap-[var(--space-2)]">
            <Dialog.Description>
              {isActive
                ? 'This category is active and can be selected.'
                : 'Activate this category to use it for this product.'}
            </Dialog.Description>
            <Alert
              icon={false}
              severity="neutral"
              title={
                isActive
                  ? 'This category can no longer be edited.'
                  : 'You won’t be able to edit it afterward.'
              }
            >
              Activation is permanent across your catalog, even if you cancel
              product creation.
            </Alert>
          </div>
          {currentCategory &&
          !currentCategory.status &&
          !categoryQuery.isError ? (
            <Alert role="alert" severity="warning">
              Category status is unavailable. Check its full details before
              continuing.
            </Alert>
          ) : null}
          {activateCategory.isError ? (
            <Alert severity="error">
              {getApiErrorMessage(activateCategory.error)}
            </Alert>
          ) : null}
          <Typography variant="body2">
            <a
              className="inline-flex items-center gap-[var(--space-0-5)] text-primary underline"
              href={getCategoryDetailRoute(category.id)}
              target="_blank"
              rel="noopener noreferrer"
            >
              View category details
              <SquareArrowOutUpRight
                aria-hidden="true"
                className="size-[var(--space-2)] shrink-0"
              />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </Typography>
        </div>
      </Dialog.Content>
      <Dialog.Footer
        closeButtonLabel="Cancel"
        closeDisabled={activateCategory.isPending}
      >
        <Button
          color="primary"
          disabled={activateCategory.isPending || (!canSelect && !canActivate)}
          onClick={handleSelectCategory}
          type="button"
        >
          {activateCategory.isPending
            ? 'Activating...'
            : isActive
              ? 'Select category'
              : 'Activate and select'}
        </Button>
      </Dialog.Footer>
    </>
  );
};
