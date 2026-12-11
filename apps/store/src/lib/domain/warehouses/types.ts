import type { Supply } from '@/lib/domain/supplies/types';
import type { TransferStatus } from '@/lib/domain/transfers/types';
import type { UnitOfMeasurement } from '@/lib/domain/units-of-measurement/types';
import type {
  WAREHOUSE_STATUS,
  WAREHOUSE_TRANSFER_DIRECTION,
} from './constants';

export type WarehouseTransferDirection =
  (typeof WAREHOUSE_TRANSFER_DIRECTION)[keyof typeof WAREHOUSE_TRANSFER_DIRECTION];

export type WarehouseTransferFilter = {
  direction: WarehouseTransferDirection;
  status: TransferStatus;
};

export type WarehouseStatus =
  (typeof WAREHOUSE_STATUS)[keyof typeof WAREHOUSE_STATUS];

export type Warehouse = {
  id: number;
  name: string;
  address: string | null;
  comment: string;
  phone: string | null;
  status: WarehouseStatus;
  totalItemQuantity: number;
  totalPrice: number;
};

export type WarehouseStockItem = {
  productVariant: {
    id: number;
    name: string;
    sku: string;
    barcode: string;
  };
  unitOfMeasurement: UnitOfMeasurement;
  quantity: number;
  totalPrice: number;
};

// The warehouse supplies endpoint omits warehouse and quantity totals.
export type WarehouseSupply = Pick<
  Supply,
  | 'id'
  | 'supplier'
  | 'status'
  | 'supplyNumber'
  | 'supplierInvoiceNumber'
  | 'totalPrice'
  | 'createdAt'
>;

export type WarehouseTransferSummaryEntry = {
  status: TransferStatus;
  count: number;
};

export type WarehouseTransferSummary = {
  incoming?: WarehouseTransferSummaryEntry[];
  outgoing?: WarehouseTransferSummaryEntry[];
};

export type WarehouseSelection = Pick<Warehouse, 'id' | 'name' | 'status'>;

export type WarehouseProductSelection = {
  productVariant: Pick<
    WarehouseStockItem['productVariant'],
    'id' | 'name' | 'sku' | 'barcode'
  >;
  unitOfMeasurement: Pick<UnitOfMeasurement, 'id' | 'name' | 'symbol'>;
  /** Unknown when the saved transfer entry has no `availableQuantity`. */
  available?: number;
};
