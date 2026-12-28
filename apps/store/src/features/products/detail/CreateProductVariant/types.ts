import type { UnitOfMeasurementSelection } from '@/lib/domain/units-of-measurement/types';

export type CreateProductVariantValues = {
  attributeValueIds: number[];
  barcode: string;
  description: string;
  name: string;
  sku: string;
  unitOfMeasurement: UnitOfMeasurementSelection | null;
};

export type CreateProductVariantDialogProps = {
  defaultUnitOfMeasurement?: UnitOfMeasurementSelection | null;
  onCreated?: (variantId: number) => Promise<void> | void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  productId: number;
};

export type CreateProductVariantDialogTriggerProps = {
  defaultUnitOfMeasurement?: UnitOfMeasurementSelection | null;
  onCreated?: (variantId: number) => Promise<void> | void;
  productId: number;
};
