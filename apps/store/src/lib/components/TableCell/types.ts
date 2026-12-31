import type Link from 'next/link';
import type { ComponentPropsWithoutRef } from 'react';

export type ProductExtendedTableCellProps = {
  href?: string;
  name: string;
  sku: string;
};

export type QuantityTableCellProps = {
  quantity: number;
  unitOfMeasurement: {
    name: string;
    symbol?: string | null;
  };
};

export type TableLinkProps = ComponentPropsWithoutRef<typeof Link> & {
  emphasis?: 'primary' | 'secondary';
};
