'use client';

import { useId } from 'react';
import type { ListFiltersSectionProps } from './types';

export const ListFiltersSection = ({
  children,
  title,
}: ListFiltersSectionProps) => {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-[var(--space-1-5)]"
    >
      <h3
        className="text-[length:var(--subtitle2-size-desktop)] leading-[var(--subtitle2-line-height-desktop)] font-[var(--subtitle2-weight)] [font-family:var(--subtitle2-family)]"
        id={titleId}
      >
        {title}
      </h3>
      {children}
    </section>
  );
};
