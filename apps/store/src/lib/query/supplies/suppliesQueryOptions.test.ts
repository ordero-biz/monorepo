import { QueryClient } from '@tanstack/react-query';
import type { SupplyDetails } from '@/lib/domain/supplies/types';
import {
  suppliesListQueryOptions,
  supplyQueryOptions,
} from './suppliesQueryOptions';

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

describe('supply query options', () => {
  it('uses a stable paginated key and unwraps fetched supplies', async () => {
    const input = { page: 2, size: 10, sort: ['createdAt,desc'] };
    const filter = { search: 'SUP-001' };
    const supplies = {
      content: [],
      page: { size: 10, number: 1, totalElements: 0, totalPages: 0 },
    };
    const fetchSupplies = vi.fn(async () => ({
      ok: true as const,
      data: supplies,
    }));
    const options = suppliesListQueryOptions(fetchSupplies, input, filter);

    expect(suppliesListQueryOptions(fetchSupplies).queryKey).toEqual([
      'supplies',
      'list',
      {},
      {},
    ]);
    expect(options.queryKey).toEqual(['supplies', 'list', input, filter]);
    await expect(createQueryClient().fetchQuery(options)).resolves.toEqual(
      supplies
    );
    expect(fetchSupplies).toHaveBeenCalledWith(input, filter);
  });

  it('throws the normalized API error', async () => {
    const error = { status: 500, message: 'Could not load supplies.' };
    const options = suppliesListQueryOptions(async () => ({
      ok: false as const,
      error,
    }));

    await expect(createQueryClient().fetchQuery(options)).rejects.toEqual(
      error
    );
  });

  it('uses the supply id for detail queries', async () => {
    const supply = {
      comment: null,
      completedAt: null,
      completedBy: null,
      supplyNumber: 'SUP-001',
      supplierInvoiceNumber: null,
      createdAt: '2026-10-28T10:00:00Z',
      createdBy: 'owner@example.test',
      updatedAt: '2026-10-28T10:00:00Z',
      updatedBy: 'owner@example.test',

      id: 7,
      status: 'DRAFT' as const,
      supplier: { id: 2, name: 'Fresh Farms', status: 'ACTIVE' },
      warehouse: { id: 3, name: 'Main warehouse', status: 'ACTIVE' },

      totalPrice: 0,
      version: 1,
      supplyEntries: [],
    } satisfies SupplyDetails;
    const fetchSupply = vi.fn(async () => ({
      ok: true as const,
      data: supply,
    }));
    const options = supplyQueryOptions(7, fetchSupply);

    expect(options.queryKey).toEqual(['supplies', 'detail', '7']);
    await expect(createQueryClient().fetchQuery(options)).resolves.toEqual(
      supply
    );
    expect(fetchSupply).toHaveBeenCalledWith(7);
  });

  it('throws the normalized API error for detail queries', async () => {
    const error = { status: 404, message: 'Supply not found.' };
    const options = supplyQueryOptions(7, async () => ({
      ok: false as const,
      error,
    }));

    await expect(createQueryClient().fetchQuery(options)).rejects.toEqual(
      error
    );
  });
});
