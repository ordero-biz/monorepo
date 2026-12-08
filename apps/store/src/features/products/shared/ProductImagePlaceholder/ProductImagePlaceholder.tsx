import { Typography } from '@ordero/ui';
import { ImageIcon } from 'lucide-react';
import type { ProductImagePlaceholderProps } from './types';

export const ProductImagePlaceholder = ({
  size = 'm',
}: ProductImagePlaceholderProps) => {
  if (size === 's') {
    return (
      <div
        aria-hidden="true"
        className="flex size-[var(--space-5)] shrink-0 items-center justify-center rounded-[var(--radius)] bg-muted text-muted-foreground"
      >
        <ImageIcon className="size-[var(--space-2-5)]" />
      </div>
    );
  }

  return (
    <div className="flex size-[var(--space-12)] shrink-0 flex-col items-center justify-center gap-[var(--space-0-5)] rounded-[var(--radius)] bg-muted text-muted-foreground">
      <ImageIcon aria-hidden="true" className="size-[var(--space-3)]" />
      <Typography color="text-secondary" variant="caption">
        No image
      </Typography>
    </div>
  );
};
