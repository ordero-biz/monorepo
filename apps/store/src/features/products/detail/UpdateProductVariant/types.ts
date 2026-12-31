import type { ProductVariant } from '@/lib/domain/products/types';
import type { UnitOfMeasurementSelection } from '@/lib/domain/units-of-measurement/types';

export type UpdateProductVariantValues = {
  attributeValueIds: number[];
  barcode: string;
  description: string;
  name: string;
  sku: string;
  unitOfMeasurement: UnitOfMeasurementSelection | null;
};

export type UpdateProductVariantFormProps = {
  onCancel: () => void;
  onUpdated: () => Promise<void> | void;
  productId: number;
  variant: ProductVariant;
};
