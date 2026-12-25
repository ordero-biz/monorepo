import type { ReactNode, Ref } from 'react';

export type ListFiltersDrawerProps = {
  /** Number of filters that differ from their defaults; status tabs are not counted. */
  activeCount: number;
  children?: ReactNode;
  onOpenChange?: (open: boolean) => void;
  onReset: () => void;
  open?: boolean;
  triggerRef?: Ref<HTMLButtonElement>;
};

export type ListFiltersSectionProps = {
  children?: ReactNode;
  title: string;
};
