import type { ReactNode, Ref } from 'react';

export type ListFiltersDrawerProps = {
  /** Number of filters that differ from their defaults; status tabs are not counted. */
  activeCount: number;
  children?: ReactNode;
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
  onReset: () => void;
  open?: boolean;
  /** Total matching items shown in the footer close button when provided. */
  resultsCount?: number;
  triggerRef?: Ref<HTMLButtonElement>;
};

export type ListFiltersSectionProps = {
  children?: ReactNode;
  title: string;
};
