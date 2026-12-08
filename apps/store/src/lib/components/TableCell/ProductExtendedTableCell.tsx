import { Copy, DataTableCell, ImagePlaceholder, Typography } from '@ordero/ui';
import type { ProductExtendedTableCellProps } from './types';

export const ProductExtendedTableCell = ({
  name,
  sku,
}: ProductExtendedTableCellProps) => (
  <DataTableCell>
    <div className="flex items-center gap-[var(--space-2)]">
      <ImagePlaceholder name={name} />
      <div className="flex min-w-0 flex-col">
        <Typography variant="body2">{name}</Typography>
        <Copy.Root>
          <Typography color="text-secondary" variant="body2">
            {sku}
          </Typography>
          <Copy.Button
            copyLabel="Copy SKU"
            onClick={(event) => event.stopPropagation()}
            size="xs"
            value={sku}
          />
        </Copy.Root>
      </div>
    </div>
  </DataTableCell>
);
