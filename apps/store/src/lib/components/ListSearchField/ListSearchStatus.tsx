import type { ListSearchStatusProps } from './types';

// Mounted with the table so screen readers hear the result count after each search.
export const ListSearchStatus = ({ message }: ListSearchStatusProps) => (
  <output aria-live="polite" className="sr-only">
    {message}
  </output>
);
