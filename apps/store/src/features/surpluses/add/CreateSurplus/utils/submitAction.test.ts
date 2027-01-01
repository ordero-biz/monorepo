import { createSurplus } from '@/lib/client/api/surpluses';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { submitCreateSurplus } from './submitAction';

vi.mock('@/lib/client/api/surpluses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/surpluses')>(
    '@/lib/client/api/surpluses'
  )),
  createSurplus: vi.fn(),
}));

const createSurplusMock = vi.mocked(createSurplus);

const initialSurplus: SurplusDetails = {
  completedAt: null,
  completedBy: null,
  createdAt: '2026-10-28T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-28T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  warehouseTransfer: null,
  type: 'MANUAL',
  status: SURPLUS_STATUS.DRAFT,
  surplusNumber: 'SUR-001',
  comment: 'First delivery',

  totalPrice: 560,
  version: 2,
  surplusEntries: [
    {
      id: 17,
      productVariant: {
        barcode: '',
        id: 11,
        name: 'Jasmine Rice 5kg',
        sku: 'RICE-5KG',
      },
      unitOfMeasurement: {
        id: 2,
        name: 'Bag',
        status: 'ACTIVE',
        symbol: 'bag',
      },
      quantity: 20,
      unitCost: 28,
      comment: 'New batch',
    },
  ],
};

describe('submitCreateSurplus', () => {
  beforeEach(() => {
    createSurplusMock.mockReset();
  });

  it('submits prepared create data and returns the saved result', async () => {
    createSurplusMock.mockResolvedValue({ ok: true, data: initialSurplus });
    const result = await submitCreateSurplus({
      warehouseId: 4,
      surplusNumber: 'SUR-001',
      surplusEntries: [],
      status: SURPLUS_STATUS.DRAFT,
    });

    expect(createSurplusMock).toHaveBeenCalledExactlyOnceWith({
      warehouseId: 4,
      surplusNumber: 'SUR-001',
      surplusEntries: [],
      status: SURPLUS_STATUS.DRAFT,
    });
    expect(result).toEqual({ ok: true, data: initialSurplus });
  });

  it('preserves backend RFC 9457 errors on create failure', async () => {
    const error = {
      status: 409,
      message: 'Surplus number is already used.',
      code: 'INVENTORY_SURPLUS_NUMBER_ALREADY_EXISTS',
    };
    createSurplusMock.mockResolvedValue({ ok: false, error });

    const result = await submitCreateSurplus({
      warehouseId: 4,
      surplusNumber: 'SUR-001',
      status: SURPLUS_STATUS.DRAFT,
    });

    expect(result).toEqual({ ok: false, error });
  });
});
