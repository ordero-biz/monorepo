import { Copy, DataTableCell, ImagePlaceholder, Typography } from '@ordero/ui';
import { TableLink } from './TableLink';
import type { ProductExtendedTableCellProps } from './types';

export const ProductExtendedTableCell = ({
  href,
  name,
  sku,
}: ProductExtendedTableCellProps) => (
  <DataTableCell>
    <div className="flex items-center gap-[var(--space-2)]">
      <ImagePlaceholder name={name} />
      <div className="flex min-w-0 flex-col">
        {href ? (
          <TableLink
            className="block w-fit text-[length:var(--body2-size-desktop)] leading-[var(--body2-line-height-desktop)] [font-family:var(--body2-family)] tracking-[var(--body2-letter-spacing)]"
            href={href}
          >
            <span className="min-w-0 text-pretty">{name}</span>
          </TableLink>
        ) : (
          <Typography variant="body2">{name}</Typography>
        )}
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
