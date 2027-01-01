import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';
import type { CreateSupplyData } from '../../src/lib/client/api/supplies/index';
import type {
  CreateTransferData,
  UpdateTransferFieldData,
} from '../../src/lib/client/api/transfers/index';
import type { Category } from '../../src/lib/domain/categories/types';
import type { InventoryCount } from '../../src/lib/domain/inventory-counts/types';
import type { LossDetails } from '../../src/lib/domain/losses/types';
import type {
  ProductGroupDetails,
  ProductVariant,
} from '../../src/lib/domain/products/types';
import type { SupplyDetails } from '../../src/lib/domain/supplies/types';
import type { SurplusDetails } from '../../src/lib/domain/surpluses/types';
import type { TransferDetails } from '../../src/lib/domain/transfers/types';
import type { UnitOfMeasurement } from '../../src/lib/domain/units-of-measurement/types';
import type {
  Warehouse,
  WarehouseStockItem,
  WarehouseSupply,
} from '../../src/lib/domain/warehouses/types';

// Test-only backend. Each browser context has its own token and saved record,
// including SSR requests, so tests can run independently and in parallel.
type Session = {
  categories?: Category[];
  inventoryCounts?: InventoryCount[];
  warehouses?: Warehouse[];
  warehouseStock?: WarehouseStockItem[];
  warehouseStockById?: Record<number, WarehouseStockItem[]>;
  warehouseSupplies?: WarehouseSupply[];
  saved: SupplyDetails;
  savedLoss?: LossDetails;
  savedSurplus?: SurplusDetails;
  savedTransfer?: TransferDetails;
  productGroup?: ProductGroupDetails;
  products: ProductVariant[];
  unit: SupplyDetails['supplyEntries'][number]['unitOfMeasurement'];
  unitsOfMeasurement?: UnitOfMeasurement[];
  readError?: boolean;
};
const sessions = new Map<string, Session>();

const readJson = async <T,>(request: IncomingMessage): Promise<T> => {
  let body = '';
  for await (const chunk of request) body += chunk;
  return JSON.parse(body);
};
const respond = ({
  response,
  status = 200,
  body,
}: {
  response: ServerResponse;
  status?: number;
  body: unknown;
}) => {
  response.writeHead(status, { 'content-type': 'application/json' });
  response.end(JSON.stringify(body));
};
const paginate = (content: unknown[]) => ({
  content,
  page: { size: 100, number: 1, totalElements: content.length, totalPages: 1 },
});

const filterByName = <T extends { name: string }>(
  items: T[],
  search: string | null
) =>
  items.filter(({ name }) =>
    name.toLowerCase().includes(search?.toLowerCase() ?? '')
  );

const filterInventoryCounts = (
  inventoryCounts: InventoryCount[],
  searchParams: URLSearchParams
) => {
  const warehouseId = searchParams.get('warehouseId');
  const status = searchParams.get('status');

  return inventoryCounts.filter(
    (inventoryCount) =>
      (!warehouseId || inventoryCount.warehouse.id === Number(warehouseId)) &&
      (!status || inventoryCount.status === status)
  );
};

// The service also matches subcategories; test sessions have no category tree.
const matchesCategory = (
  categoryId: string | null,
  productGroup: ProductGroupDetails | undefined
) => !categoryId || productGroup?.category?.id === Number(categoryId);

const filterSuppliesByNumber = (
  supplies: SupplyDetails[],
  search: string | null
) => {
  if (!search) {
    return supplies;
  }

  const normalizedSearch = search.toLowerCase();

  return supplies.filter(({ supplierInvoiceNumber, supplyNumber }) =>
    [supplyNumber, supplierInvoiceNumber].some((number) =>
      number?.toLowerCase().startsWith(normalizedSearch)
    )
  );
};

// GET /products/variants returns each variant with its product summary and without attribute values.
const toVariantListItem = (
  { productVariantAttributeValues: _attributes, ...variant }: ProductVariant,
  productGroup: ProductGroupDetails | undefined
) => ({
  ...variant,
  product: {
    id: productGroup?.id ?? variant.id,
    name: productGroup?.name ?? variant.name,
  },
});

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? '/', 'http://127.0.0.1');
    const path = url.pathname;
    if (path === '/health') {
      respond({ response, body: { ready: true } });
      return;
    }
    const sessionId = path.match(/^\/__test\/sessions\/([^/]+)$/)?.[1];
    if (sessionId) {
      if (request.method === 'PUT') {
        sessions.set(sessionId, await readJson<Session>(request));
      } else if (request.method === 'DELETE') {
        sessions.delete(sessionId);
      }
      respond({ response, body: sessions.get(sessionId) ?? null });
      return;
    }

    const token = request.headers.authorization?.replace(/^Bearer /, '');
    const session = token ? sessions.get(token) : undefined;
    if (!session) {
      respond({
        response,
        status: 401,
        body: { message: 'Unknown test session.' },
      });
      return;
    }
    if (path === '/api/v1/employees/me') {
      respond({
        response,
        body: {
          id: 'test-user',
          name: 'Supply reviewer',
          email: 'reviewer@example.test',
        },
      });
      return;
    }
    const categoryPath = /^\/api\/v1\/categories\/(\d+)$/.exec(path);
    if (categoryPath && request.method === 'GET' && session.categories) {
      const category = session.categories.find(
        ({ id }) => id === Number(categoryPath[1])
      );
      respond({
        response,
        status: category ? 200 : 404,
        body: category ?? { message: 'Category not found' },
      });
      return;
    }
    if (path === '/api/v1/categories' && session.categories) {
      if (request.method === 'GET') {
        const page = Number(url.searchParams.get('page') ?? 0);
        const size = Number(url.searchParams.get('size') ?? 10);
        respond({
          response,
          body: {
            content: session.categories.slice(page * size, (page + 1) * size),
            page: {
              number: page,
              size,
              totalElements: session.categories.length,
              totalPages: Math.ceil(session.categories.length / size),
            },
          },
        });
        return;
      }
      if (request.method === 'DELETE') {
        const { categoryIds } = await readJson<{ categoryIds: number[] }>(
          request
        );
        session.categories = session.categories.filter(
          (category) => !categoryIds.includes(category.id)
        );
        response.writeHead(204);
        response.end();
        return;
      }
    }
    const saved = session.saved;
    const warehouse: Warehouse = {
      ...saved.warehouse,
      address: null,
      comment: '',
      phone: null,
      totalItemQuantity: (session.warehouseStock ?? []).reduce(
        (total, item) => total + item.quantity,
        0
      ),
      totalPrice: (session.warehouseStock ?? []).reduce(
        (total, item) => total + item.totalPrice,
        0
      ),
    };
    const warehouseId = path.match(/^\/api\/v1\/warehouses\/(\d+)$/)?.[1];
    if (warehouseId && session.warehouses) {
      const current = session.warehouses.find(
        ({ id }) => id === Number(warehouseId)
      );
      if (!current) {
        respond({
          response,
          status: 404,
          body: { message: 'Warehouse not found.' },
        });
        return;
      }
      if (request.method === 'PATCH') {
        const { status } = await readJson<Pick<Warehouse, 'status'>>(request);
        if (current.status !== 'DRAFT' || status !== 'ACTIVE') {
          respond({
            response,
            status: 409,
            body: { message: 'Only a draft warehouse can be published.' },
          });
          return;
        }
        current.status = status;
      }
      if (request.method === 'GET' || request.method === 'PATCH') {
        respond({ response, body: current });
        return;
      }
    }
    if (
      request.method === 'GET' &&
      path === `/api/v1/warehouses/${saved.warehouse.id}`
    ) {
      respond({
        response,
        body: warehouse,
      });
      return;
    }
    const stockWarehouseId = path.match(
      /^\/api\/v1\/warehouses\/(\d+)\/stock$/
    )?.[1];
    if (
      request.method === 'GET' &&
      stockWarehouseId &&
      (session.warehouseStockById?.[Number(stockWarehouseId)] ||
        Number(stockWarehouseId) === saved.warehouse.id)
    ) {
      const stock =
        session.warehouseStockById?.[Number(stockWarehouseId)] ??
        session.warehouseStock ??
        [];
      const page = Number(url.searchParams.get('page') ?? 0);
      const size = Number(url.searchParams.get('size') ?? 10);
      respond({
        response,
        body: {
          content: stock.slice(page * size, (page + 1) * size),
          page: {
            number: page,
            size,
            totalElements: stock.length,
            totalPages: Math.ceil(stock.length / size),
          },
        },
      });
      return;
    }
    if (
      request.method === 'GET' &&
      path === `/api/v1/warehouses/${saved.warehouse.id}/supplies`
    ) {
      const supplies = session.warehouseSupplies ?? [];
      const page = Number(url.searchParams.get('page') ?? 0);
      const size = Number(url.searchParams.get('size') ?? 10);
      respond({
        response,
        body: {
          content: supplies.slice(page * size, (page + 1) * size),
          page: {
            number: page,
            size,
            totalElements: supplies.length,
            totalPages: Math.ceil(supplies.length / size),
          },
        },
      });
      return;
    }
    const isDetail = path === `/api/v1/supplies/${saved.id}`;
    if (isDetail && request.method === 'GET') {
      respond({
        response,
        status: session.readError ? 503 : 200,
        body: session.readError ? { message: 'Temporary test outage.' } : saved,
      });
      return;
    }
    if (
      (isDetail && request.method === 'PATCH') ||
      (path === '/api/v1/supplies' && request.method === 'POST')
    ) {
      const input = await readJson<
        Partial<CreateSupplyData> & { expectedVersion?: number }
      >(request);
      if (
        request.method === 'PATCH' &&
        (input.expectedVersion !== saved.version ||
          saved.status === 'COMPLETED')
      ) {
        respond({
          response,
          status: 409,
          body: { message: 'This supply was changed by another user.' },
        });
        return;
      }
      const {
        expectedVersion: _version,
        supplyEntries,
        supplierId: _supplierId,
        warehouseId: _warehouseId,
        ...fields
      } = input;
      const entries =
        supplyEntries?.map((entry, index) => {
          const product = session.products.find(
            ({ id }) => id === entry.productVariantId
          );
          if (!product)
            throw new Error(`Unknown test product ${entry.productVariantId}`);
          return {
            id: saved.version * 100 + index,
            productVariant: {
              id: product.id,
              name: product.name,
              sku: product.sku,
              barcode: product.barcode,
            },
            unitOfMeasurement: session.unit,
            quantity: entry.quantity,
            unitPrice: entry.unitPrice,
            comment: entry.comment ?? null,
          };
        }) ?? (request.method === 'POST' ? [] : saved.supplyEntries);
      session.saved = {
        ...saved,
        ...(request.method === 'POST'
          ? { comment: null, supplierInvoiceNumber: null }
          : {}),
        ...fields,
        supplyEntries: entries,

        totalPrice: entries.reduce(
          (sum, entry) => sum + entry.quantity * entry.unitPrice,
          0
        ),
        version: request.method === 'POST' ? 1 : saved.version + 1,
      };
      respond({ response, body: session.saved });
      return;
    }
    const savedLoss = session.savedLoss;
    if (
      savedLoss &&
      request.method === 'GET' &&
      path === `/api/v1/inventory-losses/${savedLoss.id}`
    ) {
      respond({ response, body: savedLoss });
      return;
    }

    const savedSurplus = session.savedSurplus;
    if (
      savedSurplus &&
      request.method === 'GET' &&
      path === `/api/v1/inventory-surpluses/${savedSurplus.id}`
    ) {
      respond({ response, body: savedSurplus });
      return;
    }
    const savedTransfer = session.savedTransfer;
    const isTransferDetail =
      savedTransfer !== undefined &&
      path === `/api/v1/warehouse-transfers/${savedTransfer.id}`;
    if (isTransferDetail && request.method === 'GET') {
      respond({
        response,
        status: session.readError ? 503 : 200,
        body: session.readError
          ? { message: 'Temporary test outage.' }
          : savedTransfer,
      });
      return;
    }
    if (
      savedTransfer &&
      ((isTransferDetail && request.method === 'PATCH') ||
        (path === '/api/v1/warehouse-transfers' && request.method === 'POST'))
    ) {
      const input = await readJson<
        (CreateTransferData | UpdateTransferFieldData) & {
          expectedVersion?: number;
        }
      >(request);
      if (
        request.method === 'PATCH' &&
        (input.expectedVersion !== savedTransfer.version ||
          savedTransfer.status !== 'DRAFT')
      ) {
        respond({
          response,
          status: 409,
          body: { message: 'This transfer was changed by another user.' },
        });
        return;
      }
      const {
        expectedVersion: _version,
        transferEntries,
        sourceWarehouseId,
        destinationWarehouseId,
        ...fields
      } = input;
      const findWarehouse = (id?: number) => {
        if (id === undefined) return undefined;
        const match = (session.warehouses ?? [warehouse]).find(
          (candidate) => candidate.id === id
        );
        if (!match) throw new Error(`Unknown test warehouse ${id}`);
        return { id: match.id, name: match.name, status: match.status };
      };
      const sourceStock =
        session.warehouseStockById?.[
          sourceWarehouseId ?? savedTransfer.sourceWarehouse.id
        ] ?? [];
      const entries =
        transferEntries?.map((entry, index) => {
          const product = session.products.find(
            ({ id }) => id === entry.productVariantId
          );
          if (!product) {
            throw new Error(`Unknown test product ${entry.productVariantId}`);
          }
          return {
            id: savedTransfer.version * 100 + index,
            productVariant: {
              id: product.id,
              name: product.name,
              sku: product.sku,
              barcode: product.barcode,
            },
            unitOfMeasurement: session.unit,
            quantity: entry.quantity,
            availableQuantity:
              sourceStock.find((item) => item.productVariant.id === product.id)
                ?.quantity ?? null,
            receivedQuantity: null,
            comment: entry.comment ?? null,
          };
        }) ?? (request.method === 'POST' ? [] : savedTransfer.transferEntries);
      session.savedTransfer = {
        ...savedTransfer,
        ...(request.method === 'POST' ? { comment: null } : {}),
        ...fields,
        sourceWarehouse:
          findWarehouse(sourceWarehouseId) ?? savedTransfer.sourceWarehouse,
        destinationWarehouse:
          findWarehouse(destinationWarehouseId) ??
          savedTransfer.destinationWarehouse,
        transferEntries: entries,
        version: request.method === 'POST' ? 1 : savedTransfer.version + 1,
      };
      respond({ response, body: session.savedTransfer });
      return;
    }
    const productGroupMatch = path.match(/^\/api\/v1\/products\/(\d+)$/);
    if (
      productGroupMatch &&
      session.productGroup &&
      String(session.productGroup.id) === productGroupMatch[1]
    ) {
      if (request.method === 'GET') {
        respond({ response, body: session.productGroup });
        return;
      }
      if (request.method === 'PATCH') {
        const body = await readJson<{
          description?: string | null;
          name?: string;
          status?: ProductGroupDetails['status'];
        }>(request);
        session.productGroup = {
          ...session.productGroup,
          ...(body.name !== undefined ? { name: body.name } : {}),
          ...(body.description !== undefined
            ? { description: body.description ?? '' }
            : {}),
          ...(body.status !== undefined ? { status: body.status } : {}),
        };
        respond({ response, body: session.productGroup });
        return;
      }
      if (request.method === 'DELETE') {
        const deletedVariantIds = new Set(
          (session.productGroup.productVariants ?? []).map(({ id }) => id)
        );
        session.productGroup = undefined;
        session.products = session.products.filter(
          (item) => !deletedVariantIds.has(item.id)
        );
        response.writeHead(200);
        response.end();
        return;
      }
    }
    const createVariantsMatch = path.match(
      /^\/api\/v1\/products\/(\d+)\/variants$/
    );
    if (
      request.method === 'POST' &&
      createVariantsMatch &&
      session.productGroup &&
      String(session.productGroup.id) === createVariantsMatch[1]
    ) {
      const inputs =
        await readJson<
          {
            barcode: string;
            description?: string;
            name: string;
            sku: string;
            status?: ProductVariant['status'];
            unitOfMeasurementId?: number;
          }[]
        >(request);
      const availableUnits = session.unitsOfMeasurement ?? [session.unit];
      const existingVariants = session.productGroup.productVariants ?? [];
      const nextBaseId =
        existingVariants.reduce((max, item) => Math.max(max, item.id), 200) + 1;
      const createdVariants: ProductVariant[] = inputs.map((item, index) => ({
        id: nextBaseId + index,
        name: item.name,
        description: item.description ?? '',
        status: item.status ?? 'DRAFT',
        sku: item.sku,
        barcode: item.barcode,
        unitOfMeasurement:
          availableUnits.find((unit) => unit.id === item.unitOfMeasurementId) ??
          session.unit,
        createdAt: '2026-07-04T10:00:00.000Z',
        productVariantAttributeValues: [],
      }));
      session.productGroup = {
        ...session.productGroup,
        productVariants: [...existingVariants, ...createdVariants],
      };
      session.products = [...session.products, ...createdVariants];
      respond({
        response,
        body: createdVariants.map((variant) => ({
          id: variant.id,
          sku: variant.sku,
          barcode: variant.barcode,
          unitOfMeasurement: variant.unitOfMeasurement,
          productVariantAttributeValues: variant.productVariantAttributeValues,
        })),
      });
      return;
    }
    const unitMatch = path.match(/^\/api\/v1\/units-of-measurement\/(\d+)$/);
    if (unitMatch) {
      const unitId = Number(unitMatch[1]);
      const availableUnits = session.unitsOfMeasurement ?? [session.unit];
      const unitIndex = availableUnits.findIndex((unit) => unit.id === unitId);
      if (unitIndex === -1) {
        respond({
          response,
          status: 404,
          body: { message: 'Unit of measurement not found.' },
        });
        return;
      }
      if (request.method === 'PATCH') {
        const patch = await readJson<Partial<UnitOfMeasurement>>(request);
        const updatedUnit: UnitOfMeasurement = {
          ...availableUnits[unitIndex],
          ...patch,
        };
        const nextUnits = [...availableUnits];
        nextUnits[unitIndex] = updatedUnit;
        session.unitsOfMeasurement = nextUnits;
        if (session.unit.id === unitId) {
          session.unit = updatedUnit;
        }
        respond({ response, body: updatedUnit });
        return;
      }
      if (request.method === 'GET') {
        respond({ response, body: availableUnits[unitIndex] });
        return;
      }
    }
    const productVariantMatch = path.match(
      /^\/api\/v1\/products\/variants\/(\d+)$/
    );
    if (productVariantMatch && session.productGroup) {
      const variantId = Number(productVariantMatch[1]);
      const availableUnits = session.unitsOfMeasurement ?? [session.unit];
      const existingVariants = session.productGroup.productVariants ?? [];
      const targetIndex = existingVariants.findIndex(
        (variant) => variant.id === variantId
      );
      if (targetIndex === -1) {
        respond({
          response,
          status: 404,
          body: { message: 'Variant not found.' },
        });
        return;
      }
      if (request.method === 'PATCH') {
        const patch = await readJson<{
          barcode?: string;
          description?: string | null;
          name?: string;
          sku?: string;
          status?: ProductVariant['status'];
          unitOfMeasurementId?: number;
        }>(request);
        const current = existingVariants[targetIndex];
        const nextUnit =
          patch.unitOfMeasurementId !== undefined
            ? (availableUnits.find(
                (unit) => unit.id === patch.unitOfMeasurementId
              ) ?? current.unitOfMeasurement)
            : current.unitOfMeasurement;
        const updated: ProductVariant = {
          ...current,
          ...(patch.name !== undefined ? { name: patch.name } : {}),
          ...(patch.sku !== undefined ? { sku: patch.sku } : {}),
          ...(patch.barcode !== undefined ? { barcode: patch.barcode } : {}),
          ...(patch.description !== undefined
            ? { description: patch.description ?? '' }
            : {}),
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          unitOfMeasurement: nextUnit,
        };
        const nextVariants = [...existingVariants];
        nextVariants[targetIndex] = updated;
        session.productGroup = {
          ...session.productGroup,
          productVariants: nextVariants,
        };
        session.products = session.products.map((item) =>
          item.id === variantId ? updated : item
        );
        respond({ response, body: updated });
        return;
      }
      if (request.method === 'DELETE') {
        session.productGroup = {
          ...session.productGroup,
          productVariants: existingVariants.filter(
            (variant) => variant.id !== variantId
          ),
        };
        session.products = session.products.filter(
          (item) => item.id !== variantId
        );
        response.writeHead(204);
        response.end();
        return;
      }
    }
    const lists: Record<string, unknown[]> = {
      '/api/v1/inventory-counts': filterInventoryCounts(
        session.inventoryCounts ?? [],
        url.searchParams
      ),
      '/api/v1/supplies': filterSuppliesByNumber(
        [saved],
        url.searchParams.get('search')
      ),
      '/api/v1/warehouse-transfers': savedTransfer ? [savedTransfer] : [],
      '/api/v1/suppliers': [saved.supplier],
      '/api/v1/warehouses': session.warehouses ?? [warehouse],
      '/api/v1/products': filterByName(
        session.productGroup ? [session.productGroup] : [],
        url.searchParams.get('search')
      ).filter(() =>
        matchesCategory(
          url.searchParams.get('categoryId'),
          session.productGroup
        )
      ),
      '/api/v1/products/variants': filterByName(
        matchesCategory(
          url.searchParams.get('categoryId'),
          session.productGroup
        )
          ? session.products
          : [],
        url.searchParams.get('search')
      ).map((variant) => toVariantListItem(variant, session.productGroup)),
      '/api/v1/units-of-measurement': session.unitsOfMeasurement ?? [
        session.unit,
      ],
    };
    if (request.method === 'GET' && lists[path]) {
      respond({ response, body: paginate(lists[path]) });
      return;
    }
    respond({
      response,
      status: 404,
      body: {
        message: `Unconfigured test endpoint: ${request.method} ${path}`,
      },
    });
  } catch (error) {
    respond({ response, status: 500, body: { message: String(error) } });
  }
});

server.listen(3101, '127.0.0.1');
