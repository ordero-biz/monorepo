export type ProductExtendedTableCellProps = {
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
