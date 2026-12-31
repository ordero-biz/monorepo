'use client';

import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { cva } from 'class-variance-authority';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { Fragment, useId, useMemo, useState } from 'react';
import { Button } from '@/ui/components/Button';
import { Checkbox } from '@/ui/components/Checkbox';
import { TablePagination } from '@/ui/components/TablePagination';
import { tableFooterRowClassName } from '@/ui/components/TablePagination/styles';
import { cn } from '@/ui/lib/utils';
import type {
  DataTableCellProps,
  DataTableColumnAlignment,
  DataTableColumnDef,
  DataTableProps,
  DataTableRowSelectionState,
  DataTableSortingState,
} from './types';

const dataTableCellVariants = cva(
  'inline-flex items-center text-card-foreground',
  {
    variants: {
      width: {
        auto: '',
        // Fill the column without letting controls determine its intrinsic width.
        full: 'w-0 min-w-full',
      },
      variant: {
        actions: 'px-[var(--spacing-2)]',
        default: 'p-[var(--spacing-2)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

const tableShellStyle = {
  boxShadow:
    'var(--card-x1) var(--card-y1) var(--card-blur1) var(--card-spread1) var(--color-grey-20), var(--card-x2) var(--card-y2) var(--card-blur2) var(--card-spread2) var(--color-grey-12)',
} satisfies CSSProperties;

const dataTableRowVariants = cva('last:[&_td]:border-b-0', {
  variants: {
    tone: {
      default:
        'bg-card hover:bg-[var(--color-grey-8)] data-[state=selected]:bg-[var(--color-grey-8)]',
      warning:
        'bg-[var(--color-warning-8)] hover:bg-[var(--color-warning-16)] data-[state=selected]:bg-[var(--color-warning-16)]',
    },
  },
  defaultVariants: { tone: 'default' },
});

const contentCellClassName =
  'p-0 align-middle text-[length:var(--body2-size-desktop)] leading-[var(--body2-line-height-desktop)] font-[var(--body2-weight)] [font-family:var(--body2-family)] text-card-foreground';

const hasContent = (content: ReactNode) =>
  content != null && typeof content !== 'boolean' && content !== '';

const resolveRowSelectionState = (
  updater:
    | DataTableRowSelectionState
    | ((
        previousState: DataTableRowSelectionState
      ) => DataTableRowSelectionState),
  previousState: DataTableRowSelectionState
) => (typeof updater === 'function' ? updater(previousState) : updater);

const resolveSortingState = (
  updater:
    | DataTableSortingState
    | ((previousState: DataTableSortingState) => DataTableSortingState),
  previousState: DataTableSortingState
) => (typeof updater === 'function' ? updater(previousState) : updater);

const getAlignmentClassName = (align?: DataTableColumnAlignment) => {
  if (align === 'center') {
    return 'text-center';
  }

  if (align === 'right') {
    return 'text-right';
  }

  return 'text-left';
};

const getAriaSort = (sortDirection: false | 'asc' | 'desc') => {
  if (sortDirection === 'asc') {
    return 'ascending';
  }

  if (sortDirection === 'desc') {
    return 'descending';
  }

  return undefined;
};

const getColumnStyle = ({
  minWidth,
  width,
}: {
  minWidth?: number | string;
  width?: number | string;
}) => {
  const resolvedWidth = typeof width === 'number' ? `${width}px` : width;
  const resolvedMinWidth =
    typeof minWidth === 'number' ? `${minWidth}px` : minWidth;

  if (!resolvedWidth && !resolvedMinWidth) {
    return undefined;
  }

  return {
    minWidth: resolvedMinWidth,
    width: resolvedWidth,
  } satisfies CSSProperties;
};

export const DataTableCell = ({
  children,
  variant,
  width,
}: DataTableCellProps) => (
  <div className={dataTableCellVariants({ variant, width })}>{children}</div>
);

const createSelectionColumn = <TData,>(): DataTableColumnDef<TData> => ({
  cell: ({ row, table }) => {
    if (!row.getCanSelect()) {
      return null;
    }

    const checkboxAriaLabel =
      table.options.meta?.dataTableSelection?.getRowCheckboxAriaLabel?.(
        row.original,
        row.index
      ) ?? `Select row ${row.index + 1}`;

    return (
      <div className="flex items-center justify-center px-[var(--spacing-1)]">
        <Checkbox
          aria-label={checkboxAriaLabel}
          checked={row.getIsSelected()}
          onCheckedChange={(checked) => row.toggleSelected(checked)}
          size="s"
        />
      </div>
    );
  },
  enableSorting: false,
  header: ({ table }) => {
    const hasSelectableRows = table
      .getRowModel()
      .rows.some((row) => row.getCanSelect());

    if (!hasSelectableRows) {
      return null;
    }

    return (
      <div className="flex items-center justify-center px-[var(--spacing-1)]">
        <Checkbox
          aria-label={
            table.options.meta?.dataTableSelection
              ?.selectAllCheckboxAriaLabel ?? 'Select all rows'
          }
          checked={table.getIsAllPageRowsSelected()}
          indeterminate={
            table.getIsSomePageRowsSelected() &&
            !table.getIsAllPageRowsSelected()
          }
          onCheckedChange={(checked) =>
            table.toggleAllPageRowsSelected(checked)
          }
          size="s"
        />
      </div>
    );
  },
  id: '__selection',
  meta: {
    align: 'center',
    width: 48,
    wrap: 'nowrap',
  },
});

export const DataTable = <TData,>({
  ariaLabel,
  bodyRef,
  rowVirtualization,
  columns,
  data,
  emptyMessage = 'No results.',
  footer,
  footerColumns,
  getRowCanSelect,
  getRowId,
  getRowTone,
  header,
  manualPagination = false,
  manualSorting = false,
  onRowSelectionChange,
  onSortingChange,
  pagination,
  rowSelection,
  rowDetails,
  selection,
  sorting,
  selectable = false,
}: DataTableProps<TData>) => {
  const detailsId = useId();
  const [uncontrolledExpandedRows, setUncontrolledExpandedRows] = useState<
    Record<string, boolean>
  >({});
  const expandedRows = rowDetails?.expandedRows ?? uncontrolledExpandedRows;
  const toggleRowDetails = (id: string) => {
    const nextRows = { ...expandedRows, [id]: !expandedRows[id] };
    if (rowDetails?.expandedRows === undefined)
      setUncontrolledExpandedRows(nextRows);
    rowDetails?.onExpandedRowsChange?.(nextRows);
  };
  const [uncontrolledRowSelection, setUncontrolledRowSelection] =
    useState<DataTableRowSelectionState>({});
  const [uncontrolledSorting, setUncontrolledSorting] =
    useState<DataTableSortingState>([]);
  const selectionRowState = selection?.rowSelection ?? rowSelection;
  const selectionChangeHandler =
    selection?.onRowSelectionChange ?? onRowSelectionChange;
  const getSelectableRow = selection?.getRowCanSelect ?? getRowCanSelect;
  const isRowSelectionEnabled = selection !== undefined || selectable;
  const hasBuiltInSelectionColumn = selection !== undefined;
  const resolvedRowSelection = selectionRowState ?? uncontrolledRowSelection;
  const resolvedSorting = sorting ?? uncontrolledSorting;
  const resolvedPagination = pagination
    ? {
        pageIndex: pagination.page,
        pageSize: pagination.rowsPerPage,
      }
    : undefined;
  const paginationRowCount = pagination?.count ?? data.length;

  const tableColumns = useMemo(() => {
    if (!hasBuiltInSelectionColumn) {
      return columns;
    }

    return [createSelectionColumn<TData>(), ...columns];
  }, [columns, hasBuiltInSelectionColumn]);

  const table = useReactTable({
    columns: tableColumns,
    data,
    enableRowSelection: isRowSelectionEnabled
      ? (row) => getSelectableRow?.(row.original, row.index) ?? true
      : false,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel:
      pagination && !manualPagination ? getPaginationRowModel() : undefined,
    getRowId,
    getSortedRowModel: manualSorting ? undefined : getSortedRowModel(),
    manualPagination: pagination ? manualPagination : false,
    manualSorting,
    meta: {
      dataTableSelection: selection,
    },
    onRowSelectionChange: (updater) => {
      const nextRowSelection = resolveRowSelectionState(
        updater,
        resolvedRowSelection
      );

      if (selectionRowState === undefined) {
        setUncontrolledRowSelection(nextRowSelection);
      }

      selectionChangeHandler?.(nextRowSelection);
    },
    onSortingChange: (updater) => {
      const nextSorting = resolveSortingState(updater, resolvedSorting);

      if (sorting === undefined) {
        setUncontrolledSorting(nextSorting);
      }

      onSortingChange?.(nextSorting);
    },
    rowCount: paginationRowCount,
    state: {
      pagination: resolvedPagination,
      rowSelection: resolvedRowSelection,
      sorting: resolvedSorting,
    },
  });

  const rows = table.getRowModel().rows;
  // After deletion the virtualizer may still reference rows that no longer exist.
  const activeVirtualization =
    (!rowDetails ||
      (!rowDetails.keepMounted && rowVirtualization?.resizeRow)) &&
    rowVirtualization?.rows.length &&
    rowVirtualization.rows.every(({ index }) => rows[index] !== undefined)
      ? rowVirtualization
      : undefined;
  const rowsToRender = activeVirtualization
    ? activeVirtualization.rows.map(({ index }) => rows[index])
    : rows;
  const headerCount = table.getHeaderGroups().length;
  // A virtual item owns both physical rows. Count open details even in skipped ranges.
  const resizeRow = rowDetails ? activeVirtualization?.resizeRow : undefined;
  const detailsBefore = useMemo(() => {
    if (!resizeRow) return;
    const offsets = [0];
    for (const row of rows)
      offsets.push(
        offsets[offsets.length - 1] + Number(!!expandedRows[row.id])
      );
    return offsets;
  }, [resizeRow, rows, expandedRows]);
  const bodyRowCount = rows.length + (detailsBefore?.[rows.length] ?? 0);
  const measureGroup = useMemo(() => {
    if (!resizeRow) return;
    return (row: HTMLTableRowElement | null) => {
      if (!row) return;
      const index = Number(row.dataset.index);
      const detail = expandedRows[rows[index].id]
        ? row.nextElementSibling
        : null;
      const observer = new ResizeObserver(() => {
        if (!row.isConnected) return;
        resizeRow(
          index,
          row.getBoundingClientRect().height +
            (detail?.getBoundingClientRect().height ?? 0)
        );
      });
      observer.observe(row);
      if (detail) observer.observe(detail);
      return () => observer.disconnect();
    };
  }, [resizeRow, expandedRows, rows]);
  const footerCells = footerColumns
    ? table.getVisibleLeafColumns().map((column) => ({
        column,
        content: Object.hasOwn(footerColumns, column.id)
          ? footerColumns[column.id]
          : undefined,
      }))
    : [];
  const hasFooterColumns = footerCells.some(({ content }) =>
    hasContent(content)
  );

  return (
    <div
      className="min-w-0 overflow-hidden rounded-[var(--card-radius)] bg-card text-card-foreground"
      data-slot="data-table"
      style={tableShellStyle}
    >
      {hasContent(header) ? (
        <div className="flex flex-wrap items-center justify-between gap-[var(--spacing-2)] p-[var(--card-content-p)]">
          {header}
        </div>
      ) : null}
      <div className="overflow-x-auto">
        <table
          aria-label={ariaLabel}
          aria-rowcount={
            activeVirtualization
              ? bodyRowCount + headerCount + Number(hasFooterColumns)
              : undefined
          }
          className="min-w-full w-max border-collapse border-spacing-0"
        >
          <thead>
            {table.getHeaderGroups().map((headerGroup, groupIndex) => (
              <tr
                key={headerGroup.id}
                aria-rowindex={
                  activeVirtualization ? groupIndex + 1 : undefined
                }
                className="bg-[var(--background-neutral)]"
              >
                {rowDetails && groupIndex === 0 ? (
                  <th
                    scope="col"
                    rowSpan={table.getHeaderGroups().length}
                    className="w-0 whitespace-nowrap bg-[var(--background-neutral)] p-0"
                  >
                    <span className="sr-only">Details</span>
                  </th>
                ) : null}
                {headerGroup.headers.map((header) => {
                  const meta = header.column.columnDef.meta;
                  const sortDirection = header.column.getIsSorted();

                  return (
                    <th
                      aria-sort={getAriaSort(sortDirection)}
                      key={header.id}
                      className={cn(
                        'bg-[var(--background-neutral)] p-0 align-middle text-[length:var(--table-head-size-desktop)] leading-[var(--table-head-line-height-desktop)] font-[var(--table-head-weight)] [font-family:var(--font-family-primary)] text-[var(--color-text-secondary)]',
                        getAlignmentClassName(meta?.align),
                        meta?.wrap === 'nowrap' && 'whitespace-nowrap'
                      )}
                      colSpan={header.colSpan}
                      scope="col"
                      style={getColumnStyle(meta ?? {})}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody ref={bodyRef}>
            {rows.length > 0 ? (
              rowsToRender.map((row, rowIndex) => {
                const virtualRow = activeVirtualization?.rows[rowIndex];
                const position = virtualRow
                  ? headerCount +
                    virtualRow.index +
                    1 +
                    (detailsBefore?.[virtualRow.index] ?? 0)
                  : undefined;
                return (
                  <Fragment key={row.id}>
                    {virtualRow && virtualRow.spacerHeightBefore > 0 ? (
                      <tr inert>
                        <td
                          colSpan={
                            row.getVisibleCells().length + Number(!!rowDetails)
                          }
                          className="p-0"
                          style={{ height: virtualRow.spacerHeightBefore }}
                        />
                      </tr>
                    ) : null}
                    <tr
                      ref={measureGroup ?? activeVirtualization?.measureRow}
                      data-index={virtualRow?.index}
                      aria-rowindex={position}
                      className={dataTableRowVariants({
                        tone: getRowTone?.(row.original, row.index),
                      })}
                      data-state={row.getIsSelected() ? 'selected' : undefined}
                    >
                      {rowDetails ? (
                        <td
                          className={cn(
                            contentCellClassName,
                            'w-0 whitespace-nowrap border-b border-dashed border-[var(--color-divider)] border-l-[length:var(--space-2px)] [border-left-style:solid]',
                            expandedRows[row.id]
                              ? 'border-l-primary'
                              : 'border-l-transparent'
                          )}
                        >
                          <DataTableCell variant="actions">
                            <Button
                              aria-label={`${expandedRows[row.id] ? 'Hide details' : 'Show details'}: ${rowDetails.getLabel(row.original, row.index)}`}
                              aria-expanded={Boolean(expandedRows[row.id])}
                              aria-controls={`${detailsId}-${row.id}`}
                              onClick={() => toggleRowDetails(row.id)}
                              type="button"
                              size="s"
                              variant="text"
                              color="primary"
                              startIcon={
                                expandedRows[row.id] ? (
                                  <ChevronUp aria-hidden="true" />
                                ) : (
                                  <ChevronDown aria-hidden="true" />
                                )
                              }
                            >
                              {expandedRows[row.id]
                                ? 'Hide details'
                                : 'Show details'}
                            </Button>
                          </DataTableCell>
                        </td>
                      ) : null}
                      {row.getVisibleCells().map((cell) => {
                        const meta = cell.column.columnDef.meta;

                        return (
                          <td
                            key={cell.id}
                            className={cn(
                              contentCellClassName,
                              'border-b border-dashed border-[var(--color-divider)]',
                              getAlignmentClassName(meta?.align),
                              meta?.wrap === 'nowrap' && 'whitespace-nowrap'
                            )}
                            style={getColumnStyle(meta ?? {})}
                          >
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </td>
                        );
                      })}
                    </tr>
                    {rowDetails &&
                    (expandedRows[row.id] || rowDetails.keepMounted) ? (
                      <tr
                        data-detail-index={virtualRow?.index}
                        aria-rowindex={
                          position === undefined ? undefined : position + 1
                        }
                        hidden={!expandedRows[row.id]}
                        className="bg-card"
                      >
                        <td
                          colSpan={row.getVisibleCells().length + 1}
                          className={cn(
                            'border-b border-dashed border-[var(--color-divider)] border-l-[length:var(--space-2px)] [border-left-style:solid] border-l-primary p-[var(--spacing-2)]',
                            (virtualRow?.index ?? rowIndex) < rows.length - 1 &&
                              'border-b-[length:var(--spacing-0-5)] [border-bottom-style:solid] border-b-muted'
                          )}
                        >
                          <section
                            id={`${detailsId}-${row.id}`}
                            aria-label={rowDetails.getLabel(
                              row.original,
                              row.index
                            )}
                          >
                            {rowDetails.render(row.original, row.index)}
                          </section>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })
            ) : (
              <tr className="bg-card">
                <td
                  className="px-[var(--spacing-2)] py-[var(--spacing-2-5)] text-center text-muted-foreground"
                  colSpan={
                    table.getAllLeafColumns().length + (rowDetails ? 1 : 0)
                  }
                >
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
          {hasFooterColumns ? (
            <tfoot>
              <tr
                aria-rowindex={
                  activeVirtualization
                    ? headerCount + bodyRowCount + 1
                    : undefined
                }
                className="bg-card"
              >
                {rowDetails ? <td /> : null}
                {footerCells.map(({ column, content }) => {
                  const meta = column.columnDef.meta;

                  return (
                    <td
                      key={column.id}
                      className={cn(
                        contentCellClassName,
                        'border-t border-dashed border-[var(--color-divider)]',
                        getAlignmentClassName(meta?.align),
                        meta?.wrap === 'nowrap' && 'whitespace-nowrap'
                      )}
                      style={getColumnStyle(meta ?? {})}
                    >
                      <DataTableCell>{content}</DataTableCell>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>
      {hasContent(footer) ? (
        <div
          className={cn(
            tableFooterRowClassName,
            'flex-wrap border-t border-dashed border-[var(--color-divider)]'
          )}
        >
          {footer}
        </div>
      ) : null}
      {pagination ? (
        <div className="border-t border-dashed border-[var(--color-divider)]">
          <TablePagination
            {...pagination}
            count={paginationRowCount}
            page={pagination.page}
            rowsPerPage={pagination.rowsPerPage}
          />
        </div>
      ) : null}
    </div>
  );
};
