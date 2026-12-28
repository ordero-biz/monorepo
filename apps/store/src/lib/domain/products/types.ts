import type {
  UnitOfMeasurement,
  UnitOfMeasurementSelection,
} from '@/lib/domain/units-of-measurement/types';
import type { PRODUCT_STATUS } from './constants';

export type ProductStatus =
  (typeof PRODUCT_STATUS)[keyof typeof PRODUCT_STATUS];

export type ProductsListFilter = {
  categoryId?: number;
  search?: string;
};

export type ProductCategory = {
  id: number;
  name: string;
  createdAt: string;
};

export type ProductVariantAttribute = {
  id: number;
  name: string;
  sortOrder: number;
  createdAt: string;
};

export type ProductVariantAttributeValue = {
  id: number;
  name: string;
  sortOrder: number;
  createdAt: string;
};

export type ProductVariantAttributeValueLink = {
  id: number;
  attribute: ProductVariantAttribute;
  attributeValue: ProductVariantAttributeValue;
};

export type ProductGroup = {
  id: number;
  name: string;
  description: string;
  status: ProductStatus;
  createdAt: string;
  category: ProductCategory;
  productVariants?: ProductVariant[];
};

export type ProductGroupDetails = ProductGroup;

export type ProductVariant = {
  id: number;
  name: string;
  description: string;
  status: ProductStatus;
  sku: string;
  barcode: string;
  unitOfMeasurement: UnitOfMeasurement;
  createdAt: string;
  productVariantAttributeValues: ProductVariantAttributeValueLink[];
};

export type ProductVariantProductSummary = {
  id: number;
  name: string;
};

/** Variant row of the paged `GET /products/variants` list, which carries its product and no attributes. */
export type ProductVariantListItem = Omit<
  ProductVariant,
  'productVariantAttributeValues'
> & {
  product: ProductVariantProductSummary;
};

export type ProductVariantSelection = Pick<
  ProductVariant,
  'id' | 'name' | 'sku'
> & {
  unitOfMeasurement?: UnitOfMeasurementSelection;
};
