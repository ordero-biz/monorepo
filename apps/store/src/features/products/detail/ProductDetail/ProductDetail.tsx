'use client';

import { Button, Card, Typography } from '@ordero/ui';
import { useProductGroupQuery } from '@/lib/hooks/products/useProductGroupQuery';
import { ProductDetailHeader } from './ProductDetailHeader';
import { ProductDetailsCard } from './ProductDetailsCard';
import { ProductVariantsSection } from './ProductVariantsSection';
import type { ProductDetailProps } from './types';

export const ProductDetail = ({ productId }: ProductDetailProps) => {
  const productQuery = useProductGroupQuery(productId);

  if (productQuery.isPending) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <Typography color="text-secondary" variant="body2">
            Loading product...
          </Typography>
        </Card.Content>
      </Card.Root>
    );
  }

  if (productQuery.isError) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <div className="flex flex-col gap-[var(--space-2)]">
            <Typography variant="body2">
              We couldn&apos;t load this product right now.
            </Typography>
            <div>
              <Button
                color="inherit"
                onClick={() => productQuery.refetch()}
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
      <ProductDetailHeader product={productQuery.data} />
      <ProductDetailsCard product={productQuery.data} />
      <ProductVariantsSection product={productQuery.data} />
    </div>
  );
};
