import type { ReceiveDiscrepancies, ReceiveSurplusUnitCost } from '../types';
import type { useReceiveDiscrepancyForm } from './hooks/useReceiveDiscrepancyForm';

export type ReceiveDiscrepancyDialogProps = {
  discrepancies: ReceiveDiscrepancies;
  disabled: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (surplusUnitCosts: ReceiveSurplusUnitCost[]) => void;
};

export type ReceiveDiscrepancyDialogFormProps = {
  discrepancies: ReceiveDiscrepancies;
  disabled: boolean;
  onConfirm: (surplusUnitCosts: ReceiveSurplusUnitCost[]) => void;
};

export type ReceiveDiscrepancyDialogFormContentProps = {
  discrepancies: ReceiveDiscrepancies;
  disabled: boolean;
  form: ReceiveDiscrepancyForm;
};

export type SurplusUnitCostFormValues = {
  entryId: number;
  surplusUnitCost: number | undefined;
};

export type ReceiveDiscrepancyFormValues = {
  surpluses: SurplusUnitCostFormValues[];
};

export type UseReceiveDiscrepancyFormArgs = {
  discrepancies: ReceiveDiscrepancies;
  onConfirm: (surplusUnitCosts: ReceiveSurplusUnitCost[]) => void;
};

export type ReceiveDiscrepancyForm = ReturnType<
  typeof useReceiveDiscrepancyForm
>['form'];
