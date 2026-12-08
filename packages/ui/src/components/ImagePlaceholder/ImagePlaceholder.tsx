import { cva } from 'class-variance-authority';
import { cn } from '@/ui/lib/utils';
import type { ImagePlaceholderProps } from './types';
import {
  getImagePlaceholderInitials,
  resolveImagePlaceholderColor,
} from './utils';

const imagePlaceholderVariants = cva(
  'inline-flex shrink-0 select-none items-center justify-center overflow-hidden [font-family:var(--font-family-primary)] uppercase leading-none [&_svg]:pointer-events-none [&_svg]:size-[60%] [&_svg]:shrink-0',
  {
    variants: {
      color: {
        error: 'bg-error-16 text-swap-darker-lighter-error',
        info: 'bg-info-16 text-swap-darker-lighter-info',
        neutral: 'bg-grey-16 text-foreground',
        primary: 'bg-primary-16 text-swap-darker-lighter-primary',
        secondary: 'bg-secondary-16 text-swap-darker-lighter-secondary',
        success: 'bg-success-16 text-swap-darker-lighter-success',
        warning: 'bg-warning-16 text-swap-darker-lighter-warning',
      },
      size: {
        xs: 'size-[var(--space-3)] rounded-[var(--radius-0-75)] text-[length:var(--avatar-size-desktop)] font-[number:var(--font-weight-600)]',
        s: 'size-[var(--space-4)] rounded-[var(--radius-1)] text-[length:var(--avatar-size-desktop)] font-[number:var(--font-weight-600)]',
        m: 'size-[var(--space-5)] rounded-[var(--radius-1)] text-[length:var(--subtitle2-size-desktop)] font-[number:var(--subtitle2-weight)]',
        l: 'size-[var(--space-6)] rounded-[var(--avatar-rounded-radius)] text-[length:var(--subtitle1-size-desktop)] font-[number:var(--subtitle1-weight)]',
        xl: 'size-[var(--space-12)] rounded-[var(--avatar-rounded-radius)] text-[length:var(--h3-size-desktop)] font-[number:var(--h3-weight)]',
      },
    },
    defaultVariants: {
      color: 'neutral',
      size: 'm',
    },
  }
);

export const ImagePlaceholder = ({
  'aria-label': ariaLabel,
  color,
  icon,
  id,
  name = '',
  ref,
  seed,
  size = 'm',
  title,
}: ImagePlaceholderProps) => {
  const resolvedColor = resolveImagePlaceholderColor({ color, name, seed });
  const initials = getImagePlaceholderInitials(name);
  const content = initials || icon;
  const accessibleLabel = ariaLabel?.trim();
  const rootClassName = cn(
    imagePlaceholderVariants({
      color: resolvedColor,
      size,
    })
  );

  if (accessibleLabel) {
    return (
      <span
        aria-label={accessibleLabel}
        className={rootClassName}
        data-slot="image-placeholder"
        id={id}
        ref={ref}
        role="img"
        title={title}
      >
        {content}
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={rootClassName}
      data-slot="image-placeholder"
      id={id}
      ref={ref}
      title={title}
    >
      {content}
    </span>
  );
};
