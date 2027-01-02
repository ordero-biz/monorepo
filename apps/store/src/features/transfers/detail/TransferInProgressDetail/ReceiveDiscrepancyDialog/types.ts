import type {
  TransferLossPreview,
  TransferSurplusPreview,
} from '@/lib/domain/transfers/types';
import type {
  ReceiveDiscrepancies,
  ReceiveDiscrepancy,
  ReceiveSurplusUnitCost,
} from '../types';
import type { useReceiveDiscrepancyForm } from './hooks/useReceiveDiscrepancyForm';

export type ReceiveDiscrepancyDialogProps = {
  transferId: number;
  description: string;
  discrepancies: ReceiveDiscrepancies;
  disabled: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (surplusUnitCosts: ReceiveSurplusUnitCost[]) => void;
};

export type ReceiveDiscrepancyDialogFormProps = {
  transferId: number;
  description: string;
  discrepancies: ReceiveDiscrepancies;
  disabled: boolean;
  onConfirm: (surplusUnitCosts: ReceiveSurplusUnitCost[]) => void;
};

export type ReceiveDiscrepancyDialogFormContentProps = {
  losses: ReceiveDiscrepancy[];
  lossPreviews: TransferLossPreview[] | undefined;
  isLossPreviewLoading: boolean;
  disabled: boolean;
  form: ReceiveDiscrepancyForm;
  surplusRows: SurplusRow[];
  hasSuggestedPrice: boolean;
  isSurplusPreviewLoading: boolean;
};

export type LossUnitCost = {
  unitCost: number;
  quantity: number;
};

export type LossValueCellProps = {
  lossPreview: TransferLossPreview | undefined;
  loading: boolean;
};

export type SurplusRow = ReceiveDiscrepancy & { clientId: string };

export type SurplusUnitCostFormValues = {
  clientId: string;
  surplusUnitCost: number | undefined;
};

export type ReceiveDiscrepancyFormValues = {
  surpluses: SurplusUnitCostFormValues[];
};

export type UseReceiveDiscrepancyFormArgs = {
  discrepancies: ReceiveDiscrepancies;
  surplusPreviews: TransferSurplusPreview[] | undefined;
  onConfirm: (surplusUnitCosts: ReceiveSurplusUnitCost[]) => void;
};

export type ReceiveDiscrepancyForm = ReturnType<
  typeof useReceiveDiscrepancyForm
>['form'];
