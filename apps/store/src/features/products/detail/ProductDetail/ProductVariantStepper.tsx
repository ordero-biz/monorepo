import { IconButton, Typography } from '@ordero/ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ProductVariantStepperProps } from './types';

export const ProductVariantStepper = ({
  activeIndex,
  onStepVariant,
  totalCount,
}: ProductVariantStepperProps) => {
  const displayIndex = activeIndex + 1;

  return (
    <div className="flex flex-wrap items-center gap-[var(--space-1)]">
      <IconButton
        aria-label="Previous variant"
        color="inherit"
        onClick={() => onStepVariant(-1)}
        size="s"
        title="Previous variant"
        type="button"
        variant="soft"
      >
        <ChevronLeft aria-hidden="true" />
      </IconButton>
      <IconButton
        aria-label="Next variant"
        color="inherit"
        onClick={() => onStepVariant(1)}
        size="s"
        title="Next variant"
        type="button"
        variant="soft"
      >
        <ChevronRight aria-hidden="true" />
      </IconButton>
      <Typography color="text-secondary" variant="caption">
        Variant {displayIndex} of {totalCount}
      </Typography>
    </div>
  );
};
