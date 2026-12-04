import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  createOpenApiMcpServer,
  DEFAULT_CACHE_TTL_MS,
  MAX_REF_DEPTH,
  mergeParameters,
  parseCacheTtlMs,
  resolveJsonPointer,
  resolveRefsInValue,
} from './server.mjs';

const SERVER_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  'server.mjs'
);

const createJsonResponse = (body, status = 200, statusText = 'OK') => ({
  ok: status >= 200 && status < 300,
  status,
  statusText,
  json: async () => body,
});

const createSampleSpec = () => ({
  openapi: '3.0.1',
  info: {
    title: 'Ordero API',
    version: '1.0.0',
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/api/v1/warehouse-transfers': {
      parameters: [
        {
          name: 'X-Tenant',
          in: 'header',
          required: false,
          schema: { type: 'string' },
        },
      ],
      get: {
        operationId: 'getTransfers',
        tags: ['warehouse-transfer-controller'],
        summary: 'List warehouse transfers',
        parameters: [
          {
            name: 'status',
            in: 'query',
            required: false,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: {
            description: 'OK',
            content: {
              '*/*': {
                schema: {
                  $ref: '#/components/schemas/PagedModelWarehouseTransferResponse',
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/categories/{id}': {
      get: {
        operationId: 'getCategory',
        tags: ['category-controller'],
        responses: {
          200: {
            description: 'OK',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/CategoryNode',
                },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      PagedModelWarehouseTransferResponse: {
        type: 'object',
        properties: {
          content: {
            type: 'array',
            items: {
              $ref: '#/components/schemas/WarehouseTransferResponse',
            },
          },
          page: {
            $ref: '#/components/schemas/PageMetadata',
          },
        },
      },
      WarehouseTransferResponse: {
        type: 'object',
        properties: {
          id: { type: 'integer', format: 'int64' },
          sourceWarehouse: {
            $ref: '#/components/schemas/WarehouseSummaryResponse',
          },
          destinationWarehouse: {
            $ref: '#/components/schemas/WarehouseSummaryResponse',
          },
          status: {
            type: 'string',
            enum: ['DRAFT', 'IN_TRANSIT', 'COMPLETED'],
          },
        },
      },
      WarehouseSummaryResponse: {
        type: 'object',
        properties: {
          id: { type: 'integer', format: 'int64' },
          name: { type: 'string' },
          status: {
            type: 'string',
            enum: ['ACTIVE', 'ARCHIVED'],
          },
        },
      },
      PageMetadata: {
        type: 'object',
        properties: {
          size: { type: 'integer' },
          number: { type: 'integer' },
          totalElements: { type: 'integer' },
          totalPages: { type: 'integer' },
        },
      },
      CategoryNode: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          parent: { $ref: '#/components/schemas/CategoryNode' },
        },
      },
      'Page<Item/Dto~1>': {
        type: 'object',
        properties: {
          label: { type: 'string' },
        },
      },
    },
  },
});

describe('parseCacheTtlMs', () => {
  it('falls back to default for unset, empty, whitespace, negative, or invalid values', () => {
    assert.equal(parseCacheTtlMs(undefined), DEFAULT_CACHE_TTL_MS);
    assert.equal(parseCacheTtlMs(''), DEFAULT_CACHE_TTL_MS);
    assert.equal(parseCacheTtlMs('   '), DEFAULT_CACHE_TTL_MS);
    assert.equal(parseCacheTtlMs('-1'), DEFAULT_CACHE_TTL_MS);
    assert.equal(parseCacheTtlMs('abc'), DEFAULT_CACHE_TTL_MS);
  });

  it('parses valid zero and positive numeric strings', () => {
    assert.equal(parseCacheTtlMs('0'), 0);
    assert.equal(parseCacheTtlMs(' 60000 '), 60_000);
  });
});

describe('resolveJsonPointer', () => {
  const spec = createSampleSpec();

  it('decodes percent-encoded URI fragments and ~0/~1 pointer escapes', () => {
    const resolved = resolveJsonPointer(
      spec,
      '#/components/schemas/Page%3CItem~1Dto~01%3E'
    );
    assert.deepEqual(resolved, spec.components.schemas['Page<Item/Dto~1>']);
  });

  it('does not traverse prototype-chain properties', () => {
    assert.equal(
      resolveJsonPointer(spec, '#/components/schemas/toString'),
      undefined
    );
    assert.equal(
      resolveJsonPointer(spec, '#/components/schemas/constructor'),
      undefined
    );
    assert.equal(
      resolveJsonPointer(spec, '#/components/schemas/__proto__'),
      undefined
    );
    assert.equal(resolveJsonPointer(spec, '#/paths/valueOf'), undefined);
  });

  it('returns undefined for non-local pointers', () => {
    assert.equal(resolveJsonPointer(spec, 'external.json#/foo'), undefined);
  });
});

describe('resolveRefsInValue', () => {
  it('fully resolves nested paginated DTOs and enum arrays without hitting MAX_REF_DEPTH', () => {
    const spec = createSampleSpec();
    const responses = spec.paths['/api/v1/warehouse-transfers'].get.responses;
    const resolved = resolveRefsInValue(responses, spec);
    const itemProps =
      resolved['200'].content['*/*'].schema.properties.content.items.properties;

    assert.deepEqual(itemProps.status, {
      type: 'string',
      enum: ['DRAFT', 'IN_TRANSIT', 'COMPLETED'],
    });
    assert.deepEqual(itemProps.sourceWarehouse, {
      type: 'object',
      properties: {
        id: { type: 'integer', format: 'int64' },
        name: { type: 'string' },
        status: {
          type: 'string',
          enum: ['ACTIVE', 'ARCHIVED'],
        },
      },
    });
    assert.equal(JSON.stringify(resolved).includes('$maxDepthReached'), false);
  });

  it('guards circular references with $circularRef', () => {
    const spec = createSampleSpec();
    const resolved = resolveRefsInValue(
      { $ref: '#/components/schemas/CategoryNode' },
      spec
    );
    assert.deepEqual(resolved.properties.parent, {
      $circularRef: '#/components/schemas/CategoryNode',
    });
  });

  it('preserves $ref when MAX_REF_DEPTH is exceeded across distinct refs', () => {
    const schemas = {};
    for (let i = 0; i <= MAX_REF_DEPTH + 2; i++) {
      schemas[`Node${i}`] =
        i <= MAX_REF_DEPTH + 1
          ? {
              type: 'object',
              properties: {
                next: { $ref: `#/components/schemas/Node${i + 1}` },
              },
            }
          : { type: 'string' };
    }
    const spec = { paths: {}, components: { schemas } };

    const resolved = resolveRefsInValue(
      { $ref: '#/components/schemas/Node0' },
      spec
    );

    let cursor = resolved;
    for (let i = 0; i < MAX_REF_DEPTH - 1; i++) {
      cursor = cursor.properties.next;
    }
    assert.deepEqual(cursor.properties.next, {
      $ref: `#/components/schemas/Node${MAX_REF_DEPTH}`,
      $maxDepthReached: true,
    });
  });

  it('merges sibling properties alongside $ref', () => {
    const spec = createSampleSpec();
    const resolved = resolveRefsInValue(
      {
        $ref: '#/components/schemas/PageMetadata',
        description: 'Pagination details',
      },
      spec
    );
    assert.equal(resolved.description, 'Pagination details');
    assert.equal(resolved.type, 'object');
    assert.equal(resolved.properties.totalElements.type, 'integer');
  });
});

describe('mergeParameters', () => {
  it('merges path and operation parameters with operation overriding duplicates', () => {
    const merged = mergeParameters(
      [
        { name: 'id', in: 'path', required: true },
        { name: 'status', in: 'query', required: false },
      ],
      [{ name: 'status', in: 'query', required: true }],
      { paths: {} }
    );
    assert.equal(merged.length, 2);
    assert.equal(merged[1].required, true);
  });

  it('handles nullish parameter arrays safely', () => {
    assert.deepEqual(mergeParameters(null, undefined, { paths: {} }), []);
  });
});

describe('createOpenApiMcpServer tool handlers', () => {
  it('resolves get_endpoint with nested DTOs and rejects non-HTTP-method or prototype keys', async () => {
    const spec = createSampleSpec();
    const server = createOpenApiMcpServer({
      fetchImpl: async () => createJsonResponse(spec),
    });

    const valid = await server.executeTool('get_endpoint', {
      path: '/api/v1/warehouse-transfers',
      method: 'GET',
    });
    assert.equal(valid.isError, false);
    assert.equal(valid.payload.parameters.length, 2);
    assert.deepEqual(
      valid.payload.responses['200'].content['*/*'].schema.properties.content
        .items.properties.status.enum,
      ['DRAFT', 'IN_TRANSIT', 'COMPLETED']
    );

    const nonMethodKey = await server.executeTool('get_endpoint', {
      path: '/api/v1/warehouse-transfers',
      method: 'parameters',
    });
    assert.equal(nonMethodKey.isError, true);
    assert.deepEqual(nonMethodKey.payload.availableMethods, ['GET']);

    const protoMethod = await server.executeTool('get_endpoint', {
      path: '/api/v1/warehouse-transfers',
      method: '__proto__',
    });
    assert.equal(protoMethod.isError, true);

    const protoPath = await server.executeTool('get_endpoint', {
      path: '__proto__',
      method: 'GET',
    });
    assert.equal(protoPath.isError, true);
  });

  it('rejects prototype keys in get_schema and resolves case-insensitive matches', async () => {
    const spec = createSampleSpec();
    const server = createOpenApiMcpServer({
      fetchImpl: async () => createJsonResponse(spec),
    });

    const protoSchema = await server.executeTool('get_schema', {
      name: 'toString',
    });
    assert.equal(protoSchema.isError, true);

    const constructorSchema = await server.executeTool('get_schema', {
      name: 'constructor',
    });
    assert.equal(constructorSchema.isError, true);

    const matched = await server.executeTool('get_schema', {
      name: 'categorynode',
    });
    assert.equal(matched.isError, false);
    assert.equal(matched.payload.name, 'CategoryNode');
    assert.deepEqual(matched.payload.schema.properties.parent, {
      $circularRef: '#/components/schemas/CategoryNode',
    });
  });

  it('caches specs until TTL expires and prevents stale in-flight fetches from clobbering refresh_spec', async () => {
    let now = 1_000;
    let fetchCount = 0;

    let resolveFirstFetch;
    const firstFetchPromise = new Promise((resolve) => {
      resolveFirstFetch = resolve;
    });

    const staleSpec = createSampleSpec();
    staleSpec.info.version = '1.0.0-stale';
    const freshSpec = createSampleSpec();
    freshSpec.info.version = '2.0.0-fresh';

    const server = createOpenApiMcpServer({
      cacheTtlMs: 5_000,
      nowImpl: () => now,
      fetchImpl: async () => {
        fetchCount += 1;
        if (fetchCount === 1) {
          await firstFetchPromise;
          return createJsonResponse(staleSpec);
        }
        return createJsonResponse(freshSpec);
      },
    });

    const initialCall = server.fetchSpec();
    const refreshResult = await server.executeTool('refresh_spec', {});
    assert.equal(refreshResult.isError, false);
    assert.equal(refreshResult.payload.version, '2.0.0-fresh');

    // Now finish the older slow fetch after refresh_spec already completed.
    resolveFirstFetch();
    await initialCall;

    // Subsequent cached read must still serve the fresher spec, not staleSpec.
    const cached = await server.fetchSpec();
    assert.equal(cached.info.version, '2.0.0-fresh');
    assert.equal(fetchCount, 2);

    // Advance past TTL to verify re-fetch.
    now += 6_000;
    await server.fetchSpec();
    assert.equal(fetchCount, 3);
  });
});

describe('stdio JSON-RPC transport', () => {
  it('handles initialize, tools/list, notifications, invalid JSON, and trailing EOF lines', async () => {
    const child = spawn(process.execPath, [SERVER_PATH], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });

    const input = [
      JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2025-03-26' },
      }),
      JSON.stringify({
        jsonrpc: '2.0',
        method: 'notifications/initialized',
      }),
      'not-valid-json',
      JSON.stringify({
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/list',
      }),
      // Final request intentionally omits trailing newline to verify EOF flush.
      JSON.stringify({
        jsonrpc: '2.0',
        id: 3,
        method: 'ping',
      }),
    ].join('\n');

    child.stdin.end(input);

    const exitCode = await new Promise((resolve, reject) => {
      child.on('error', reject);
      child.on('close', resolve);
    });

    assert.equal(exitCode, 0, stderr);
    assert.equal(stderr, '');

    const messages = stdout
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));

    assert.equal(messages.length, 4);
    assert.equal(messages[0].id, 1);
    assert.equal(messages[0].result.serverInfo.name, 'ordero-openapi');
    assert.equal(messages[1].id, null);
    assert.equal(messages[1].error.code, -32700);
    assert.equal(messages[2].id, 2);
    assert.equal(messages[2].result.tools.length, 6);
    assert.equal(messages[3].id, 3);
    assert.deepEqual(messages[3].result, {});
  });
});
