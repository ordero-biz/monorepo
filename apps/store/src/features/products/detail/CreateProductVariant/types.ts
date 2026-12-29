export type CreateProductVariantValues = {
  attributeValueIds: number[];
  barcode: string;
  description: string;
  name: string;
  sku: string;
};

export type CreateProductVariantDialogProps = {
  onCreated?: (variantId: number) => Promise<void> | void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  productId: number;
};

export type CreateProductVariantDialogTriggerProps = {
  onCreated?: (variantId: number) => Promise<void> | void;
  productId: number;
};
