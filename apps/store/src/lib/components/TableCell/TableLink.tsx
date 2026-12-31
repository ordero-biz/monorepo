import { cn } from '@ordero/ui';
import Link from 'next/link';
import type { TableLinkProps } from './types';

export const tableLinkUnderlineClassName =
  'underline-offset-4 [@media(hover:none)]:underline [@media(hover:none)]:decoration-[var(--border)]';

export const TableLink = ({
  className,
  emphasis = 'primary',
  ...props
}: TableLinkProps) => (
  <Link
    className={cn(
      'max-w-full rounded-[var(--radius-sm)] outline-none transition-colors hover:text-[var(--color-text-body)] hover:underline focus-visible:ring-2 focus-visible:ring-ring',
      tableLinkUnderlineClassName,
      emphasis === 'primary' && 'font-600',
      className
    )}
    {...props}
  />
);
