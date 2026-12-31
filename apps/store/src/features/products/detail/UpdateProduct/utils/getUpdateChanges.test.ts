import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductGroupDetails } from '@/lib/domain/products/types';
import { getProductUpdateChanges } from './getUpdateChanges';

const product: ProductGroupDetails = {
  id: 42,
  name: 'Classic Cotton Tee',
  description: '280gsm organic cotton',
  status: PRODUCT_STATUS.DRAFT,
  createdAt: '2026-07-03T07:20:30.291Z',
  category: {
    id: 2,
    name: 'Apparel',
    status: 'ACTIVE',
    createdAt: '2026-07-01T07:20:30.291Z',
  },
};

describe('getProductUpdateChanges', () => {
  it('returns undefined when normalized values are unchanged', () => {
    expect(
      getProductUpdateChanges({
        formValue: {
          category: { id: 2, name: 'Renamed apparel', status: 'ACTIVE' },
          description: ' 280gsm organic cotton ',
          name: ' Classic Cotton Tee ',
        },
        product,
      })
    ).toBeUndefined();
  });

  it('returns undefined when both initial and next descriptions are blank', () => {
    expect(
      getProductUpdateChanges({
        formValue: {
          category: { id: 2, name: 'Apparel', status: 'ACTIVE' },
          description: '   ',
          name: product.name,
        },
        product: { ...product, description: '' },
      })
    ).toBeUndefined();
  });

  it('returns only changed normalized fields', () => {
    expect(
      getProductUpdateChanges({
        formValue: {
          category: { id: 5, name: 'Basics', status: 'ACTIVE' },
          description: product.description,
          name: ' Heavyweight Cotton Tee ',
        },
        product,
      })
    ).toEqual({
      categoryId: 5,
      name: 'Heavyweight Cotton Tee',
    });
  });

  it('sends null when clearing an existing description', () => {
    expect(
      getProductUpdateChanges({
        formValue: {
          category: { id: 2, name: 'Apparel', status: 'ACTIVE' },
          description: '   ',
          name: product.name,
        },
        product,
      })
    ).toEqual({
      description: null,
    });
  });
});
