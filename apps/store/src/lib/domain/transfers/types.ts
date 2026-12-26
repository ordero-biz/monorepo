import type { UnitOfMeasurement } from '@/lib/domain/units-of-measurement/types';
import type { WarehouseSelection } from '@/lib/domain/warehouses/types';
import type { TRANSFER_STATUS } from './constants';

export type TransferStatus =
  (typeof TRANSFER_STATUS)[keyof typeof TRANSFER_STATUS];

export type TransferProductVariantSummary = {
  id: number;
  name: string;
  sku: string;
  barcode: string;
};

export type TransferEntry = {
  id: number;
  productVariant: TransferProductVariantSummary;
  unitOfMeasurement: UnitOfMeasurement;
  quantity: number;
  availableQuantity: number | null;
  receivedQuantity: number | null;
  comment: string | null;
};

export type Transfer = {
  id: number;
  sourceWarehouse: WarehouseSelection;
  destinationWarehouse: WarehouseSelection;
  transferNumber: string;
  status: TransferStatus;
  comment: string | null;
  dispatchedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  version: number;
};

export type TransferReference = {
  id: number;
  transferNumber: string;
  completedAt: string | null;
};

export type TransferDetails = Transfer & {
  /** Cost of the sent products; an estimate for drafts, null when unknown. */
  totalPrice: number | null;
  dispatchedBy: string | null;
  rejectedAt: string | null;
  rejectedBy: string | null;
  rejectionReason: string | null;
  rejectionComment: string | null;
  completedBy: string | null;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  transferEntries: TransferEntry[];
};

export type TransferEntryCount = {
  transferEntryId: number;
  dispatchedQuantity: number;
  receivedQuantity: number;
};

export type TransferLossOrigin = {
  type: string;
  documentId: number;
};

export type TransferLossAllocation = {
  missingQuantity: number;
  unitCost: number;
  totalLoss: number;
  origin: TransferLossOrigin | null;
};

export type TransferLossPreview = {
  transferEntryId: number;
  totalLoss: number;
  lossAllocations: TransferLossAllocation[];
};

export type TransferSurplusPreview = {
  transferEntryId: number;
  surplusQuantity: number;
  suggestedUnitCost: number | null;
};
