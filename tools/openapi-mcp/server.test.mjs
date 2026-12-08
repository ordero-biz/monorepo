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
  SUPPORTED_PROTOCOL_VERSIONS,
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
      $resolvedFrom: '#/components/schemas/WarehouseSummaryResponse',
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

  it('merges annotation sibling properties alongside $ref', () => {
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

  it('preserves $ref without overwriting inherited constraints when sibling schema keywords are present', () => {
    const spec = {
      openapi: '3.1.0',
      paths: {},
      components: {
        schemas: {
          BaseEntity: {
            type: 'object',
            required: ['id'],
            properties: {
              id: { type: 'string' },
            },
          },
          OwnerSummary: {
            type: 'object',
            properties: {
              name: { type: 'string' },
            },
          },
        },
      },
    };

    const resolved = resolveRefsInValue(
      {
        $ref: '#/components/schemas/BaseEntity',
        required: ['label'],
        properties: {
          label: { type: 'string' },
          owner: { $ref: '#/components/schemas/OwnerSummary' },
        },
      },
      spec
    );

    assert.equal(resolved.$ref, '#/components/schemas/BaseEntity');
    assert.deepEqual(resolved.required, ['label']);
    assert.deepEqual(resolved.properties.label, { type: 'string' });
    assert.deepEqual(resolved.properties.owner, {
      $resolvedFrom: '#/components/schemas/OwnerSummary',
      type: 'object',
      properties: {
        name: { type: 'string' },
      },
    });
  });

  it('preserves $resolvedFrom provenance on Springdoc PatchField wrapper schemas', () => {
    const spec = {
      openapi: '3.1.0',
      paths: {},
      components: {
        schemas: {
          UpdateTransferRequest: {
            type: 'object',
            properties: {
              sourceWarehouseId: {
                $ref: '#/components/schemas/PatchFieldLong',
              },
              comment: { $ref: '#/components/schemas/PatchFieldString' },
            },
          },
          PatchFieldLong: {
            type: 'object',
            properties: {
              present: { type: 'boolean' },
              undefined: { type: 'boolean' },
            },
          },
          PatchFieldString: {
            type: 'object',
            properties: {
              present: { type: 'boolean' },
              undefined: { type: 'boolean' },
            },
          },
        },
      },
    };

    const resolved = resolveRefsInValue(
      { $ref: '#/components/schemas/UpdateTransferRequest' },
      spec
    );

    assert.equal(
      resolved.properties.sourceWarehouseId.$resolvedFrom,
      '#/components/schemas/PatchFieldLong'
    );
    assert.equal(
      resolved.properties.comment.$resolvedFrom,
      '#/components/schemas/PatchFieldString'
    );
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

  it('deduplicates chained parameter $ref entries when operation overrides a path parameter', () => {
    const spec = {
      paths: {},
      components: {
        parameters: {
          StatusAlias: { $ref: '#/components/parameters/StatusParam' },
          StatusParam: {
            name: 'status',
            in: 'query',
            required: false,
            schema: { type: 'string' },
          },
        },
      },
    };

    const merged = mergeParameters(
      [{ $ref: '#/components/parameters/StatusAlias' }],
      [{ name: 'status', in: 'query', required: true }],
      spec
    );

    assert.equal(merged.length, 1);
    assert.equal(merged[0].required, true);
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

  it('resolves Path Item $ref endpoints across list_endpoints, search_endpoints, and get_endpoint', async () => {
    const spec = {
      openapi: '3.1.0',
      paths: {
        '/api/v1/orders': {
          $ref: '#/components/pathItems/OrdersPathItem',
        },
        '/api/v1/circular': {
          $ref: '#/components/pathItems/CircularPathItem',
        },
      },
      components: {
        pathItems: {
          OrdersPathItem: {
            parameters: [
              {
                name: 'status',
                in: 'query',
                schema: { $ref: '#/components/schemas/OrderStatus' },
              },
            ],
            get: {
              operationId: 'listOrders',
              tags: ['order-controller'],
              summary: 'List orders',
              responses: { 200: { description: 'OK' } },
            },
          },
          CircularPathItem: {
            $ref: '#/components/pathItems/CircularPathItem',
          },
        },
        schemas: {
          OrderStatus: {
            type: 'string',
            enum: ['NEW', 'SHIPPED'],
          },
        },
      },
    };

    const server = createOpenApiMcpServer({
      fetchImpl: async () => createJsonResponse(spec),
    });

    const listed = await server.executeTool('list_endpoints', {
      tag: 'order',
      method: 'get',
      pathPrefix: '/api/v1/orders',
    });
    assert.equal(listed.isError, false);
    assert.equal(listed.payload.total, 1);
    assert.equal(listed.payload.endpoints[0].path, '/api/v1/orders');

    const searched = await server.executeTool('search_endpoints', {
      query: 'OrderStatus',
      method: 'GET',
    });
    assert.equal(searched.isError, false);
    assert.equal(searched.payload.total, 1);
    assert.equal(searched.payload.endpoints[0].operationId, 'listOrders');

    const details = await server.executeTool('get_endpoint', {
      path: '/api/v1/orders',
      method: 'GET',
    });
    assert.equal(details.isError, false);
    assert.equal(details.payload.operationId, 'listOrders');
    assert.deepEqual(details.payload.parameters[0].schema.enum, [
      'NEW',
      'SHIPPED',
    ]);
  });

  it('supports list_endpoints filters, list_schemas query, search_endpoints component parameter refs, and resolveRefs=false', async () => {
    const spec = createSampleSpec();
    spec.components.parameters = {
      TenantParam: {
        name: 'tenantId',
        in: 'query',
        schema: { $ref: '#/components/schemas/TenantIdentifier' },
      },
    };
    spec.components.schemas.TenantIdentifier = {
      type: 'string',
      format: 'uuid',
    };
    spec.paths['/api/v1/categories/{id}'].parameters = [
      { $ref: '#/components/parameters/TenantParam' },
    ];

    const server = createOpenApiMcpServer({
      fetchImpl: async () => createJsonResponse(spec),
    });

    const filteredEndpoints = await server.executeTool('list_endpoints', {
      tag: 'category',
    });
    assert.equal(filteredEndpoints.payload.total, 1);
    assert.equal(
      filteredEndpoints.payload.endpoints[0].path,
      '/api/v1/categories/{id}'
    );
    assert.deepEqual(filteredEndpoints.payload.availableTags, [
      'category-controller',
      'warehouse-transfer-controller',
    ]);

    const searchedByComponentParamSchema = await server.executeTool(
      'search_endpoints',
      { query: 'TenantIdentifier' }
    );
    assert.equal(searchedByComponentParamSchema.payload.total, 1);
    assert.equal(
      searchedByComponentParamSchema.payload.endpoints[0].operationId,
      'getCategory'
    );

    const multiWordSearch = await server.executeTool('search_endpoints', {
      query: 'warehouse transfer status',
    });
    assert.equal(multiWordSearch.payload.total, 1);
    assert.equal(
      multiWordSearch.payload.endpoints[0].path,
      '/api/v1/warehouse-transfers'
    );

    const unmatchedMultiWordSearch = await server.executeTool(
      'search_endpoints',
      { query: 'warehouse nonexistent' }
    );
    assert.equal(unmatchedMultiWordSearch.payload.total, 0);

    const listedSchemas = await server.executeTool('list_schemas', {
      query: 'warehouse',
    });
    assert.equal(listedSchemas.payload.total, 3);
    assert.deepEqual(listedSchemas.payload.schemas, [
      'PagedModelWarehouseTransferResponse',
      'WarehouseSummaryResponse',
      'WarehouseTransferResponse',
    ]);

    const rawEndpoint = await server.executeTool('get_endpoint', {
      path: '/api/v1/categories/{id}',
      method: 'GET',
      resolveRefs: false,
    });
    assert.equal(
      rawEndpoint.payload.responses['200'].content['application/json'].schema
        .$ref,
      '#/components/schemas/CategoryNode'
    );

    const rawSchema = await server.executeTool('get_schema', {
      name: 'CategoryNode',
      resolveRefs: false,
    });
    assert.equal(
      rawSchema.payload.schema.properties.parent.$ref,
      '#/components/schemas/CategoryNode'
    );

    const missingPath = await server.executeTool('get_endpoint', {
      path: '/api/v1/warehouse',
      method: 'GET',
    });
    assert.equal(missingPath.isError, true);
    assert.deepEqual(missingPath.payload.suggestions, [
      '/api/v1/warehouse-transfers',
    ]);

    const missingSchema = await server.executeTool('get_schema', {
      name: 'Warehouse',
    });
    assert.equal(missingSchema.isError, true);
    assert.equal(missingSchema.payload.suggestions.length, 3);
  });

  it('negotiates supported protocol versions and reports JSON-RPC and tool errors cleanly', async () => {
    const messages = [];
    const server = createOpenApiMcpServer({
      fetchImpl: async () => createJsonResponse({ notOpenApi: true }),
      writeMessage: (msg) => {
        messages.push(msg);
      },
    });

    await server.handleMessage({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-03-26' },
    });
    await server.handleMessage({
      jsonrpc: '2.0',
      id: 2,
      method: 'initialize',
      params: { protocolVersion: '2099-01-01' },
    });
    await server.handleMessage({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: {},
    });
    await server.handleMessage({
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: { name: 'unknown_tool', arguments: {} },
    });
    await server.handleMessage({
      jsonrpc: '2.0',
      id: 5,
      method: 'tools/call',
      params: { name: 'search_endpoints', arguments: { query: '   ' } },
    });
    await server.handleMessage({
      jsonrpc: '2.0',
      id: 6,
      method: 'tools/call',
      params: { name: 'list_endpoints', arguments: {} },
    });
    await server.handleMessage({
      jsonrpc: '2.0',
      id: 7,
      method: 'tools/call',
      params: { name: 'list_endpoints', arguments: ['invalid'] },
    });
    await server.handleMessage({
      jsonrpc: '2.0',
      id: 8,
      method: 'tools/call',
      params: { name: 'list_endpoints', arguments: null },
    });
    await server.handleMessage({
      jsonrpc: '2.0',
      id: 9,
    });

    assert.equal(messages[0].result.protocolVersion, '2025-03-26');
    assert.equal(
      messages[1].result.protocolVersion,
      SUPPORTED_PROTOCOL_VERSIONS[0]
    );
    assert.equal(messages[2].error.code, -32602);
    assert.equal(messages[3].result.isError, true);
    assert.match(
      JSON.parse(messages[3].result.content[0].text).error,
      /Unknown tool/
    );
    assert.equal(messages[4].result.isError, true);
    assert.match(
      JSON.parse(messages[4].result.content[0].text).error,
      /Parameter "query" must be a non-empty string/
    );
    assert.equal(messages[5].result.isError, true);
    assert.match(
      JSON.parse(messages[5].result.content[0].text).error,
      /does not look like a valid OpenAPI document/
    );
    assert.equal(messages[6].error.code, -32602);
    assert.equal(messages[7].error.code, -32602);
    assert.equal(messages[8].error.code, -32600);

    const failingHttpMessages = [];
    const failingServer = createOpenApiMcpServer({
      fetchImpl: async () =>
        createJsonResponse({ error: 'down' }, 503, 'Service Unavailable'),
      writeMessage: (msg) => {
        failingHttpMessages.push(msg);
      },
    });
    await failingServer.handleMessage({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: 'list_endpoints', arguments: {} },
    });
    assert.equal(failingHttpMessages[0].result.isError, true);
    assert.match(
      failingHttpMessages[0].result.content[0].text,
      /HTTP 503 Service Unavailable/
    );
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
