#!/usr/bin/env node

/**
 * Repo-local stdio MCP server for inspecting the live Ordero OpenAPI/Swagger spec.
 * Shared across all MCP-compatible agents (Antigravity, Claude Code, Codex, etc.).
 * See docs/openapi-mcp.md for architecture, file map, and environment options.
 */

import process from 'node:process';

const DEFAULT_OPENAPI_URL =
  'https://ordero-service-production.up.railway.app/v3/api-docs';
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 15_000;
const MAX_REF_DEPTH = 12;

const SERVER_INFO = {
  name: 'ordero-openapi',
  version: '1.0.0',
};

const HTTP_METHODS = new Set([
  'get',
  'post',
  'put',
  'patch',
  'delete',
  'head',
  'options',
  'trace',
]);

const OPENAPI_URL = process.env.OPENAPI_URL || DEFAULT_OPENAPI_URL;
const parsedTtl = Number(process.env.OPENAPI_CACHE_TTL_MS);
const CACHE_TTL_MS =
  Number.isFinite(parsedTtl) && parsedTtl >= 0
    ? parsedTtl
    : DEFAULT_CACHE_TTL_MS;

let cachedSpec = null;
let cachedAt = 0;
let inflightFetch = null;

const TOOLS = [
  {
    name: 'list_endpoints',
    description:
      'List available endpoints from the live Ordero OpenAPI spec. Supports optional filtering by tag, HTTP method, or path prefix.',
    inputSchema: {
      type: 'object',
      properties: {
        tag: {
          type: 'string',
          description:
            'Optional case-insensitive substring filter on OpenAPI tag (e.g. "warehouse", "store", "auth").',
        },
        method: {
          type: 'string',
          description:
            'Optional HTTP method filter (e.g. "GET", "POST", "PATCH", "DELETE").',
        },
        pathPrefix: {
          type: 'string',
          description:
            'Optional path prefix filter (e.g. "/api/v1/warehouses").',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'search_endpoints',
    description:
      'Search endpoints in the live Ordero OpenAPI spec by keyword across paths, operationIds, summaries, descriptions, tags, parameter names, and referenced schema names.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Case-insensitive search query.',
        },
        method: {
          type: 'string',
          description: 'Optional HTTP method filter (e.g. "GET", "POST").',
        },
      },
      required: ['query'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_endpoint',
    description:
      'Get the full contract for a single OpenAPI endpoint (parameters, requestBody, responses, security, and resolved DTO schemas).',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description:
            'Exact OpenAPI path (e.g. "/api/v1/warehouses" or "/api/v1/warehouses/{id}").',
        },
        method: {
          type: 'string',
          description:
            'HTTP method (e.g. "GET", "POST", "PUT", "PATCH", "DELETE").',
        },
        resolveRefs: {
          type: 'boolean',
          description:
            'Whether to inline $ref schemas with cycle protection (default: true).',
        },
      },
      required: ['path', 'method'],
      additionalProperties: false,
    },
  },
  {
    name: 'list_schemas',
    description:
      'List component schema names from the live Ordero OpenAPI spec, optionally filtered by keyword.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Optional case-insensitive substring filter on schema name.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_schema',
    description:
      'Get a single schema definition from components.schemas in the live Ordero OpenAPI spec.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Schema name from components.schemas.',
        },
        resolveRefs: {
          type: 'boolean',
          description:
            'Whether to inline nested $ref schemas with cycle protection (default: true).',
        },
      },
      required: ['name'],
      additionalProperties: false,
    },
  },
  {
    name: 'refresh_spec',
    description:
      'Force a fresh fetch of the live Ordero OpenAPI spec, bypassing the in-memory cache.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
];

const fetchSpec = async (forceRefresh = false) => {
  const now = Date.now();
  if (!forceRefresh && cachedSpec && now - cachedAt < CACHE_TTL_MS) {
    return cachedSpec;
  }

  if (inflightFetch && !forceRefresh) {
    return inflightFetch;
  }

  const request = (async () => {
    const response = await fetch(OPENAPI_URL, {
      headers: {
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      throw new Error(
        `Failed to fetch OpenAPI spec from ${OPENAPI_URL}: HTTP ${response.status} ${response.statusText}`
      );
    }

    const spec = await response.json();
    if (!spec || typeof spec !== 'object' || !spec.paths) {
      throw new Error(
        `Response from ${OPENAPI_URL} does not look like a valid OpenAPI document.`
      );
    }

    cachedSpec = spec;
    cachedAt = Date.now();
    return spec;
  })();

  inflightFetch = request;
  try {
    return await request;
  } finally {
    if (inflightFetch === request) {
      inflightFetch = null;
    }
  }
};

const resolveJsonPointer = (root, pointer) => {
  if (typeof pointer !== 'string' || !pointer.startsWith('#/')) {
    return undefined;
  }

  const segments = pointer
    .slice(2)
    .split('/')
    .map((segment) => segment.replace(/~1/g, '/').replace(/~0/g, '~'));

  let current = root;
  for (const segment of segments) {
    if (current == null || typeof current !== 'object' || !(segment in current)) {
      return undefined;
    }
    current = current[segment];
  }

  return current;
};

const resolveRefsInValue = (
  value,
  spec,
  ancestors = new Set(),
  depth = 0
) => {
  if (value == null || typeof value !== 'object') {
    return value;
  }

  if (depth >= MAX_REF_DEPTH) {
    return { $maxDepthReached: true };
  }

  if (Array.isArray(value)) {
    return value.map((item) =>
      resolveRefsInValue(item, spec, ancestors, depth + 1)
    );
  }

  if (typeof value.$ref === 'string') {
    const ref = value.$ref;
    if (ancestors.has(ref)) {
      return { $circularRef: ref };
    }

    const target = resolveJsonPointer(spec, ref);
    if (target === undefined) {
      return value;
    }

    const nextAncestors = new Set(ancestors);
    nextAncestors.add(ref);
    const resolvedTarget = resolveRefsInValue(
      target,
      spec,
      nextAncestors,
      depth + 1
    );

    const siblingKeys = Object.keys(value).filter((key) => key !== '$ref');
    if (
      siblingKeys.length === 0 ||
      resolvedTarget == null ||
      typeof resolvedTarget !== 'object' ||
      Array.isArray(resolvedTarget)
    ) {
      return resolvedTarget;
    }

    const merged = { ...resolvedTarget };
    for (const key of siblingKeys) {
      merged[key] = resolveRefsInValue(
        value[key],
        spec,
        ancestors,
        depth + 1
      );
    }
    return merged;
  }

  const result = {};
  for (const [key, entryValue] of Object.entries(value)) {
    result[key] = resolveRefsInValue(entryValue, spec, ancestors, depth + 1);
  }
  return result;
};

const collectRefs = (value, out = new Set()) => {
  if (value == null || typeof value !== 'object') {
    return out;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      collectRefs(item, out);
    }
    return out;
  }

  if (typeof value.$ref === 'string') {
    out.add(value.$ref);
  }

  for (const entryValue of Object.values(value)) {
    collectRefs(entryValue, out);
  }
  return out;
};

const mergeParameters = (pathParameters = [], operationParameters = [], spec) => {
  const merged = new Map();

  const addParameter = (rawParam) => {
    const resolved =
      rawParam && typeof rawParam.$ref === 'string'
        ? resolveJsonPointer(spec, rawParam.$ref) || rawParam
        : rawParam;
    if (!resolved || typeof resolved !== 'object') {
      return;
    }
    const key = `${resolved.in || ''}:${resolved.name || ''}`;
    merged.set(key, rawParam);
  };

  for (const param of pathParameters) {
    addParameter(param);
  }
  for (const param of operationParameters) {
    addParameter(param);
  }

  return Array.from(merged.values());
};

const collectAllEndpoints = (spec) => {
  const endpoints = [];
  const tags = new Set();

  for (const [path, pathItem] of Object.entries(spec.paths || {})) {
    if (!pathItem || typeof pathItem !== 'object') {
      continue;
    }

    for (const [method, operation] of Object.entries(pathItem)) {
      const lowerMethod = method.toLowerCase();
      if (!HTTP_METHODS.has(lowerMethod) || !operation || typeof operation !== 'object') {
        continue;
      }

      const opTags = Array.isArray(operation.tags) ? operation.tags : [];
      for (const tag of opTags) {
        tags.add(tag);
      }

      endpoints.push({
        method: lowerMethod.toUpperCase(),
        path,
        operationId: operation.operationId || null,
        tags: opTags,
        summary: operation.summary || null,
        deprecated: Boolean(operation.deprecated),
        pathItem,
        operation,
      });
    }
  }

  endpoints.sort((a, b) => {
    if (a.path !== b.path) {
      return a.path.localeCompare(b.path);
    }
    return a.method.localeCompare(b.method);
  });

  return {
    endpoints,
    tags: Array.from(tags).sort((a, b) => a.localeCompare(b)),
  };
};

const toEndpointSummary = ({ method, path, operationId, tags, summary, deprecated }) => {
  const item = { method, path };
  if (operationId) {
    item.operationId = operationId;
  }
  if (tags.length > 0) {
    item.tags = tags;
  }
  if (summary) {
    item.summary = summary;
  }
  if (deprecated) {
    item.deprecated = true;
  }
  return item;
};

const handleListEndpoints = async (args = {}) => {
  const spec = await fetchSpec();
  const { endpoints, tags } = collectAllEndpoints(spec);

  const tagFilter =
    typeof args.tag === 'string' && args.tag.trim()
      ? args.tag.trim().toLowerCase()
      : null;
  const methodFilter =
    typeof args.method === 'string' && args.method.trim()
      ? args.method.trim().toUpperCase()
      : null;
  const pathPrefix =
    typeof args.pathPrefix === 'string' && args.pathPrefix.trim()
      ? args.pathPrefix.trim()
      : null;

  const filtered = endpoints.filter((endpoint) => {
    if (methodFilter && endpoint.method !== methodFilter) {
      return false;
    }
    if (pathPrefix && !endpoint.path.startsWith(pathPrefix)) {
      return false;
    }
    if (
      tagFilter &&
      !endpoint.tags.some((tag) => tag.toLowerCase().includes(tagFilter))
    ) {
      return false;
    }
    return true;
  });

  return {
    total: filtered.length,
    availableTags: tags,
    endpoints: filtered.map(toEndpointSummary),
  };
};

const handleSearchEndpoints = async (args = {}) => {
  if (typeof args.query !== 'string' || !args.query.trim()) {
    throw new Error('Parameter "query" must be a non-empty string.');
  }

  const query = args.query.trim().toLowerCase();
  const methodFilter =
    typeof args.method === 'string' && args.method.trim()
      ? args.method.trim().toUpperCase()
      : null;

  const spec = await fetchSpec();
  const { endpoints } = collectAllEndpoints(spec);

  const matches = endpoints.filter((endpoint) => {
    if (methodFilter && endpoint.method !== methodFilter) {
      return false;
    }

    const params = mergeParameters(
      endpoint.pathItem.parameters,
      endpoint.operation.parameters,
      spec
    );
    const paramNames = params
      .map((param) => {
        const resolved =
          param && typeof param.$ref === 'string'
            ? resolveJsonPointer(spec, param.$ref) || param
            : param;
        return resolved?.name || '';
      })
      .filter(Boolean);

    const refs = Array.from(collectRefs(endpoint.operation));

    const searchableParts = [
      endpoint.path,
      endpoint.operationId || '',
      endpoint.summary || '',
      endpoint.operation.description || '',
      ...endpoint.tags,
      ...paramNames,
      ...refs,
    ];

    return searchableParts.some((part) => part.toLowerCase().includes(query));
  });

  return {
    query: args.query.trim(),
    total: matches.length,
    endpoints: matches.map(toEndpointSummary),
  };
};

const handleGetEndpoint = async (args = {}) => {
  if (typeof args.path !== 'string' || !args.path.trim()) {
    throw new Error('Parameter "path" must be a non-empty string.');
  }
  if (typeof args.method !== 'string' || !args.method.trim()) {
    throw new Error('Parameter "method" must be a non-empty string.');
  }

  const targetPath = args.path.trim();
  const targetMethod = args.method.trim().toLowerCase();
  const resolveRefs = args.resolveRefs !== false;

  const spec = await fetchSpec();
  const pathItem = spec.paths?.[targetPath];

  if (!pathItem || typeof pathItem !== 'object') {
    const normalized = targetPath.toLowerCase();
    const suggestions = Object.keys(spec.paths || {})
      .filter(
        (candidate) =>
          candidate.toLowerCase().includes(normalized) ||
          normalized.includes(candidate.toLowerCase())
      )
      .slice(0, 10);

    return {
      isError: true,
      payload: {
        error: `Path "${targetPath}" not found in OpenAPI spec.`,
        suggestions,
      },
    };
  }

  const operation = pathItem[targetMethod];
  if (!operation || typeof operation !== 'object') {
    const availableMethods = Object.keys(pathItem)
      .filter((key) => HTTP_METHODS.has(key.toLowerCase()))
      .map((key) => key.toUpperCase());

    return {
      isError: true,
      payload: {
        error: `Method "${targetMethod.toUpperCase()}" not found for path "${targetPath}".`,
        availableMethods,
      },
    };
  }

  const mergedParams = mergeParameters(
    pathItem.parameters,
    operation.parameters,
    spec
  );

  const rawDetails = {
    method: targetMethod.toUpperCase(),
    path: targetPath,
    operationId: operation.operationId || null,
    tags: operation.tags || [],
    summary: operation.summary || null,
    description: operation.description || null,
    deprecated: Boolean(operation.deprecated),
    security: operation.security ?? spec.security ?? [],
    parameters: mergedParams,
    requestBody: operation.requestBody ?? null,
    responses: operation.responses ?? {},
  };

  if (!resolveRefs) {
    return { isError: false, payload: rawDetails };
  }

  return {
    isError: false,
    payload: {
      ...rawDetails,
      parameters: resolveRefsInValue(rawDetails.parameters, spec),
      requestBody: resolveRefsInValue(rawDetails.requestBody, spec),
      responses: resolveRefsInValue(rawDetails.responses, spec),
    },
  };
};

const handleListSchemas = async (args = {}) => {
  const spec = await fetchSpec();
  const schemas = Object.keys(spec.components?.schemas || {}).sort((a, b) =>
    a.localeCompare(b)
  );
  const query =
    typeof args.query === 'string' && args.query.trim()
      ? args.query.trim().toLowerCase()
      : null;

  const filtered = query
    ? schemas.filter((name) => name.toLowerCase().includes(query))
    : schemas;

  return {
    total: filtered.length,
    schemas: filtered,
  };
};

const handleGetSchema = async (args = {}) => {
  if (typeof args.name !== 'string' || !args.name.trim()) {
    throw new Error('Parameter "name" must be a non-empty string.');
  }

  const requestedName = args.name.trim();
  const resolveRefs = args.resolveRefs !== false;
  const spec = await fetchSpec();
  const schemas = spec.components?.schemas || {};

  let matchedName = requestedName;
  if (!(matchedName in schemas)) {
    const lower = requestedName.toLowerCase();
    const caseInsensitive = Object.keys(schemas).find(
      (key) => key.toLowerCase() === lower
    );
    if (caseInsensitive) {
      matchedName = caseInsensitive;
    } else {
      const suggestions = Object.keys(schemas)
        .filter((key) => key.toLowerCase().includes(lower))
        .slice(0, 10);

      return {
        isError: true,
        payload: {
          error: `Schema "${requestedName}" not found in components.schemas.`,
          suggestions,
        },
      };
    }
  }

  const schema = schemas[matchedName];
  const refPath = `#/components/schemas/${matchedName}`;
  const resolved = resolveRefs
    ? resolveRefsInValue(schema, spec, new Set([refPath]), 0)
    : schema;

  return {
    isError: false,
    payload: {
      name: matchedName,
      schema: resolved,
    },
  };
};

const handleRefreshSpec = async () => {
  const spec = await fetchSpec(true);
  const { endpoints, tags } = collectAllEndpoints(spec);
  const schemaCount = Object.keys(spec.components?.schemas || {}).length;

  return {
    url: OPENAPI_URL,
    openapi: spec.openapi || spec.swagger || null,
    title: spec.info?.title || null,
    version: spec.info?.version || null,
    endpointCount: endpoints.length,
    schemaCount,
    tagCount: tags.length,
    fetchedAt: new Date(cachedAt).toISOString(),
  };
};

const executeTool = async (name, args) => {
  switch (name) {
    case 'list_endpoints':
      return { isError: false, payload: await handleListEndpoints(args) };
    case 'search_endpoints':
      return { isError: false, payload: await handleSearchEndpoints(args) };
    case 'get_endpoint':
      return handleGetEndpoint(args);
    case 'list_schemas':
      return { isError: false, payload: await handleListSchemas(args) };
    case 'get_schema':
      return handleGetSchema(args);
    case 'refresh_spec':
      return { isError: false, payload: await handleRefreshSpec() };
    default:
      return {
        isError: true,
        payload: { error: `Unknown tool: ${name}` },
      };
  }
};

const writeMessage = (message) => {
  process.stdout.write(`${JSON.stringify(message)}\n`);
};

const sendResult = (id, result) => {
  writeMessage({
    jsonrpc: '2.0',
    id,
    result,
  });
};

const sendError = (id, code, message) => {
  writeMessage({
    jsonrpc: '2.0',
    id,
    error: {
      code,
      message,
    },
  });
};

const handleMessage = async (message) => {
  if (!message || typeof message !== 'object') {
    return;
  }

  const hasId = Object.prototype.hasOwnProperty.call(message, 'id');
  const { id, method, params } = message;

  // Notifications have no id and must not receive a response.
  if (!hasId) {
    return;
  }

  try {
    if (method === 'initialize') {
      const requestedVersion =
        typeof params?.protocolVersion === 'string' && params.protocolVersion
          ? params.protocolVersion
          : '2025-03-26';

      sendResult(id, {
        protocolVersion: requestedVersion,
        capabilities: {
          tools: {},
        },
        serverInfo: SERVER_INFO,
      });
      return;
    }

    if (method === 'ping') {
      sendResult(id, {});
      return;
    }

    if (method === 'tools/list') {
      sendResult(id, { tools: TOOLS });
      return;
    }

    if (method === 'tools/call') {
      const toolName = params?.name;
      const toolArgs = params?.arguments ?? {};
      if (typeof toolName !== 'string' || !toolName) {
        sendError(id, -32602, 'Invalid params: missing tool name.');
        return;
      }

      try {
        const { isError, payload } = await executeTool(toolName, toolArgs);
        sendResult(id, {
          content: [
            {
              type: 'text',
              text: JSON.stringify(payload, null, 2),
            },
          ],
          ...(isError ? { isError: true } : {}),
        });
      } catch (toolError) {
        const errorMessage =
          toolError instanceof Error ? toolError.message : String(toolError);
        sendResult(id, {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: errorMessage }, null, 2),
            },
          ],
          isError: true,
        });
      }
      return;
    }

    sendError(id, -32601, `Method not found: ${method}`);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    sendError(id, -32603, errorMessage);
  }
};

let buffer = '';

process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buffer += chunk;

  let newlineIndex = buffer.indexOf('\n');
  while (newlineIndex !== -1) {
    const line = buffer.slice(0, newlineIndex).replace(/\r$/, '').trim();
    buffer = buffer.slice(newlineIndex + 1);

    if (line.length > 0) {
      try {
        const parsed = JSON.parse(line);
        void handleMessage(parsed);
      } catch (parseError) {
        const errorMessage =
          parseError instanceof Error ? parseError.message : String(parseError);
        sendError(null, -32700, `Parse error: ${errorMessage}`);
      }
    }

    newlineIndex = buffer.indexOf('\n');
  }
});

process.stdin.on('error', (err) => {
  process.stderr.write(`ordero-openapi stdin error: ${err.message}\n`);
});
