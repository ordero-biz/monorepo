import type { RefObject } from 'react';

export type ListAppliedFilterValue = {
  id: string;
  label: string;
  onRemove: () => void;
};

export type ListAppliedFilter = {
  id: string;
  label: string;
  values: ListAppliedFilterValue[];
};

export type ListAppliedFiltersProps = {
  filters: ListAppliedFilter[];
  /** Receives focus when the last applied value is removed, usually the Filters button. */
  focusTargetRef: RefObject<HTMLElement | null>;
  onClear: () => void;
};
