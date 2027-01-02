import type {
  Column,
  ColumnDef,
  PaginationState,
  Row,
  RowData,
  RowSelectionState,
  SortingState,
  Table,
} from '@tanstack/react-table';
import type { ReactNode, Ref } from 'react';
import type { TablePaginationProps } from '@/ui/components/TablePagination';

export type DataTableColumnAlignment = 'left' | 'center' | 'right';

export type DataTableColumnWrap = 'wrap' | 'nowrap';

export type DataTableCellVariant = 'actions' | 'default';

export type DataTableColumnMeta = {
  align?: DataTableColumnAlignment;
  minWidth?: number | string;
  width?: number | string;
  wrap?: DataTableColumnWrap;
};

declare module '@tanstack/react-table' {
  interface ColumnMeta<TData extends RowData, TValue>
    extends DataTableColumnMeta {}

  // biome-ignore lint/style/useConsistentTypeDefinitions: TanStack module augmentation requires an interface.
  interface TableMeta<TData extends RowData> {
    dataTableSelection?: DataTableSelectionProps<TData>;
  }
}

export type DataTableColumnDef<TData> = ColumnDef<TData, unknown>;

export type DataTableColumnHeaderProps<TData extends RowData> = {
  column: Column<TData, unknown>;
  title: string;
};

export type DataTableSelectionColumnHeaderProps<TData extends RowData> = {
  checkboxAriaLabel: string;
  column: Column<TData, unknown>;
  table: Table<TData>;
  title: string;
};

export type DataTableSelectionCellProps<TData extends RowData> = {
  checkboxAriaLabel: string;
  children: ReactNode;
  row: Row<TData>;
};

export type DataTableCellProps = {
  children: ReactNode;
  variant?: DataTableCellVariant;
  /** Fill the column's available width, for example for editable fields. */
  width?: 'auto' | 'full';
};

export type DataTableRowSelectionState = RowSelectionState;
export type DataTableRowTone = 'default' | 'warning';

export type DataTableSelectionProps<TData> = {
  getRowCanSelect?: (row: TData, index: number) => boolean;
  getRowCheckboxAriaLabel?: (row: TData, index: number) => string;
  onRowSelectionChange?: (rowSelection: DataTableRowSelectionState) => void;
  rowSelection?: DataTableRowSelectionState;
  selectAllCheckboxAriaLabel?: string;
};

export type UseDataTableSelectionArgs<TData> = {
  data?: TData[];
  getRowId: (row: TData, index: number) => string;
  getRowCanSelect?: DataTableSelectionProps<TData>['getRowCanSelect'];
  getRowCheckboxAriaLabel?: DataTableSelectionProps<TData>['getRowCheckboxAriaLabel'];
  selectAllCheckboxAriaLabel?: string;
};

export type DataTablePaginationState = PaginationState;

export type DataTablePaginationProps = Omit<TablePaginationProps, 'count'> & {
  count?: number;
};

export type DataTableSortingState = SortingState;

/** Summary content keyed by resolved leaf column IDs. */
export type DataTableFooterColumns = Partial<Record<string, ReactNode>>;

export type DataTableRowDetailsProps<TData> = {
  /** Identifies the detail region and adds row context to Show/Hide details. */
  getLabel: (row: TData, index: number) => string;
  render: (row: TData, index: number) => ReactNode;
  expandedRows?: Record<string, boolean>;
  onExpandedRowsChange?: (expandedRows: Record<string, boolean>) => void;
  /** Preserve mounted form fields while their detail row is hidden. */
  keepMounted?: boolean;
};

export type DataTableProps<TData> = {
  ariaLabel: string;
  bodyRef?: Ref<HTMLTableSectionElement>;
  /** Rows to mount from the final flat model, including both endpoints and every visible row. */
  rowVirtualization?: {
    measureRow: Ref<HTMLTableRowElement>;
    /** Opt in to expandable rows. Receives the combined data and detail height. */
    resizeRow?: (index: number, height: number) => void;
    rows: readonly { index: number; spacerHeightBefore: number }[];
  };
  columns: DataTableColumnDef<TData>[];
  data: TData[];
  emptyMessage?: string;
  /** Content below the scrollable table and above pagination, aligned to the end. */
  footer?: ReactNode;
  /** One summary row aligned with the visible columns; cell padding is provided. */
  footerColumns?: DataTableFooterColumns;
  getRowCanSelect?: (row: TData, index: number) => boolean;
  getRowId?: (originalRow: TData, index: number, parent?: Row<TData>) => string;
  /** Visual emphasis only; include a visible explanation in the row content. */
  getRowTone?: (row: TData, index: number) => DataTableRowTone;
  /** Content above the column headers, outside horizontal scrolling; padding is provided. */
  header?: ReactNode;
  manualPagination?: boolean;
  manualSorting?: boolean;
  onRowSelectionChange?: (rowSelection: DataTableRowSelectionState) => void;
  onSortingChange?: (sorting: DataTableSortingState) => void;
  pagination?: DataTablePaginationProps;
  rowSelection?: DataTableRowSelectionState;
  rowDetails?: DataTableRowDetailsProps<TData>;
  selection?: DataTableSelectionProps<TData>;
  sorting?: DataTableSortingState;
  selectable?: boolean;
};
