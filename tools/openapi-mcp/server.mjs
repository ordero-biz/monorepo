#!/usr/bin/env node

/**
 * Repo-local stdio MCP server for inspecting the live Ordero OpenAPI/Swagger spec.
 * Shared across all MCP-compatible agents (Antigravity, Claude Code, Codex, etc.).
 * See docs/openapi-mcp.md for architecture, file map, and environment options.
 */

import { realpathSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

export const DEFAULT_OPENAPI_URL =
  'https://ordero-service-production.up.railway.app/v3/api-docs';
export const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;
export const FETCH_TIMEOUT_MS = 15_000;
export const MAX_REF_DEPTH = 12;
export const MAX_TRAVERSAL_DEPTH = 64;

const SERVER_INFO = {
  name: 'ordero-openapi',
  version: '1.0.0',
};

export const SUPPORTED_PROTOCOL_VERSIONS = [
  '2025-11-25',
  '2025-06-18',
  '2025-03-26',
  '2024-11-05',
];

const READ_ONLY_TOOL_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
};

const REF_MERGEABLE_ANNOTATIONS = new Set([
  'description',
  'summary',
  'title',
  'deprecated',
  'default',
  'example',
  'examples',
  'readOnly',
  'writeOnly',
  'nullable',
]);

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

export const parseCacheTtlMs = (rawValue) => {
  if (typeof rawValue !== 'string') {
    return DEFAULT_CACHE_TTL_MS;
  }

  const trimmed = rawValue.trim();
  if (!trimmed) {
    return DEFAULT_CACHE_TTL_MS;
  }

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_CACHE_TTL_MS;
};

export const TOOLS = [
  {
    name: 'list_endpoints',
    description:
      'List available endpoints from the live Ordero OpenAPI spec. Supports optional filtering by tag, HTTP method, or path prefix.',
    annotations: READ_ONLY_TOOL_ANNOTATIONS,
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
    annotations: READ_ONLY_TOOL_ANNOTATIONS,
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
    annotations: READ_ONLY_TOOL_ANNOTATIONS,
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
    annotations: READ_ONLY_TOOL_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description:
            'Optional case-insensitive substring filter on schema name.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_schema',
    description:
      'Get a single schema definition from components.schemas in the live Ordero OpenAPI spec.',
    annotations: READ_ONLY_TOOL_ANNOTATIONS,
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
    annotations: READ_ONLY_TOOL_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
];

const decodePointerSegment = (segment) => {
  let decoded = segment;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    // Keep raw segment if it contains a malformed percent sequence.
  }
  return decoded.replace(/~1/g, '/').replace(/~0/g, '~');
};

const escapePointerSegment = (segment) =>
  segment.replace(/~/g, '~0').replace(/\//g, '~1');

export const resolveJsonPointer = (root, pointer) => {
  if (typeof pointer !== 'string' || !pointer.startsWith('#/')) {
    return undefined;
  }

  const segments = pointer.slice(2).split('/').map(decodePointerSegment);

  let current = root;
  for (const segment of segments) {
    if (
      current == null ||
      typeof current !== 'object' ||
      !Object.hasOwn(current, segment)
    ) {
      return undefined;
    }
    current = current[segment];
  }

  return current;
};

export const resolveRefsInValue = (
  value,
  spec,
  ancestors = new Set(),
  refDepth = 0,
  traversalDepth = 0
) => {
  if (value == null || typeof value !== 'object') {
    return value;
  }

  if (traversalDepth >= MAX_TRAVERSAL_DEPTH) {
    return { $maxDepthReached: true };
  }

  if (Array.isArray(value)) {
    return value.map((item) =>
      resolveRefsInValue(item, spec, ancestors, refDepth, traversalDepth + 1)
    );
  }

  if (typeof value.$ref === 'string') {
    const ref = value.$ref;
    const siblingKeys = Object.keys(value).filter((key) => key !== '$ref');
    const hasConstraintSiblings = siblingKeys.some(
      (key) => !REF_MERGEABLE_ANNOTATIONS.has(key)
    );

    // Schema keywords alongside $ref (OpenAPI 3.1 / JSON Schema 2020-12) apply
    // in addition to the target schema. Preserve $ref so flattening cannot
    // overwrite referenced fields or alter keyword scope, while still resolving
    // nested $ref values inside sibling properties.
    if (hasConstraintSiblings) {
      const preserved = { $ref: ref };
      for (const key of siblingKeys) {
        preserved[key] = resolveRefsInValue(
          value[key],
          spec,
          ancestors,
          refDepth,
          traversalDepth + 1
        );
      }
      return preserved;
    }

    if (ancestors.has(ref)) {
      return { $circularRef: ref };
    }

    if (refDepth >= MAX_REF_DEPTH) {
      return { $ref: ref, $maxDepthReached: true };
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
      refDepth + 1,
      traversalDepth + 1
    );

    if (
      resolvedTarget == null ||
      typeof resolvedTarget !== 'object' ||
      Array.isArray(resolvedTarget)
    ) {
      return resolvedTarget;
    }

    const isSentinel =
      Object.hasOwn(resolvedTarget, '$circularRef') ||
      Object.hasOwn(resolvedTarget, '$maxDepthReached');
    const merged = isSentinel
      ? { ...resolvedTarget }
      : { $resolvedFrom: ref, ...resolvedTarget };

    for (const key of siblingKeys) {
      merged[key] = resolveRefsInValue(
        value[key],
        spec,
        ancestors,
        refDepth,
        traversalDepth + 1
      );
    }
    return merged;
  }

  const result = {};
  for (const [key, entryValue] of Object.entries(value)) {
    result[key] = resolveRefsInValue(
      entryValue,
      spec,
      ancestors,
      refDepth,
      traversalDepth + 1
    );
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

const resolveParameter = (parameter, spec) => {
  const visited = new Set();
  let resolved = parameter;

  while (
    resolved &&
    typeof resolved === 'object' &&
    typeof resolved.$ref === 'string'
  ) {
    const ref = resolved.$ref;
    if (visited.has(ref) || visited.size >= MAX_REF_DEPTH) {
      break;
    }
    const target = resolveJsonPointer(spec, ref);
    if (!target || typeof target !== 'object' || Array.isArray(target)) {
      break;
    }
    visited.add(ref);
    resolved = target;
  }

  return resolved;
};

export const mergeParameters = (pathParameters, operationParameters, spec) => {
  const merged = new Map();
  let unnamedIndex = 0;

  const addParameter = (rawParam) => {
    const resolved = resolveParameter(rawParam, spec);
    if (!resolved || typeof resolved !== 'object') {
      return;
    }

    const paramIn = typeof resolved.in === 'string' ? resolved.in : '';
    const paramName = typeof resolved.name === 'string' ? resolved.name : '';
    const key =
      paramIn || paramName
        ? `${paramIn}:${paramName}`
        : typeof rawParam.$ref === 'string'
          ? `ref:${rawParam.$ref}`
          : `unnamed:${unnamedIndex++}`;
    merged.set(key, rawParam);
  };

  if (Array.isArray(pathParameters)) {
    for (const param of pathParameters) {
      addParameter(param);
    }
  }
  if (Array.isArray(operationParameters)) {
    for (const param of operationParameters) {
      addParameter(param);
    }
  }

  return Array.from(merged.values());
};

const resolvePathItem = (pathItem, spec, visited = new Set()) => {
  if (!pathItem || typeof pathItem !== 'object' || Array.isArray(pathItem)) {
    return pathItem;
  }

  const ref = pathItem.$ref;
  if (
    typeof ref !== 'string' ||
    visited.has(ref) ||
    visited.size >= MAX_REF_DEPTH
  ) {
    return pathItem;
  }

  const target = resolveJsonPointer(spec, ref);
  if (!target || typeof target !== 'object' || Array.isArray(target)) {
    return pathItem;
  }

  const nextVisited = new Set(visited);
  nextVisited.add(ref);
  const resolvedTarget = resolvePathItem(target, spec, nextVisited);
  const { $ref: _ignoredRef, ...localOverrides } = pathItem;
  return { ...resolvedTarget, ...localOverrides };
};

const collectAllEndpoints = (spec) => {
  const endpoints = [];
  const tags = new Set();

  for (const [endpointPath, rawPathItem] of Object.entries(spec.paths || {})) {
    const pathItem = resolvePathItem(rawPathItem, spec);
    if (!pathItem || typeof pathItem !== 'object') {
      continue;
    }

    for (const [method, operation] of Object.entries(pathItem)) {
      const lowerMethod = method.toLowerCase();
      if (
        !HTTP_METHODS.has(lowerMethod) ||
        !operation ||
        typeof operation !== 'object'
      ) {
        continue;
      }

      const opTags = Array.isArray(operation.tags) ? operation.tags : [];
      for (const tag of opTags) {
        tags.add(tag);
      }

      endpoints.push({
        method: lowerMethod.toUpperCase(),
        path: endpointPath,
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

const toEndpointSummary = ({
  method,
  path: endpointPath,
  operationId,
  tags,
  summary,
  deprecated,
}) => {
  const item = { method, path: endpointPath };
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

export const createOpenApiMcpServer = ({
  openapiUrl = process.env.OPENAPI_URL?.trim() || DEFAULT_OPENAPI_URL,
  cacheTtlMs = parseCacheTtlMs(process.env.OPENAPI_CACHE_TTL_MS),
  fetchImpl = fetch,
  nowImpl = () => Date.now(),
  writeMessage = (message) => {
    process.stdout.write(`${JSON.stringify(message)}\n`);
  },
} = {}) => {
  let cachedSpec = null;
  let cachedAt = 0;
  let inflightFetch = null;
  let fetchGeneration = 0;

  const fetchSpec = async (forceRefresh = false) => {
    const now = nowImpl();
    if (!forceRefresh && cachedSpec && now - cachedAt < cacheTtlMs) {
      return cachedSpec;
    }

    if (inflightFetch && !forceRefresh) {
      return inflightFetch;
    }

    const generation = ++fetchGeneration;
    const request = (async () => {
      const response = await fetchImpl(openapiUrl, {
        headers: {
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });

      if (!response.ok) {
        throw new Error(
          `Failed to fetch OpenAPI spec from ${openapiUrl}: HTTP ${response.status} ${response.statusText}`
        );
      }

      const spec = await response.json();
      if (
        !spec ||
        typeof spec !== 'object' ||
        !spec.paths ||
        typeof spec.paths !== 'object' ||
        Array.isArray(spec.paths)
      ) {
        throw new Error(
          `Response from ${openapiUrl} does not look like a valid OpenAPI document.`
        );
      }

      if (generation === fetchGeneration) {
        cachedSpec = spec;
        cachedAt = nowImpl();
      }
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

    const queryTokens = args.query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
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
      const refs = collectRefs(endpoint.operation);
      const paramNames = params
        .map((param) => {
          collectRefs(param, refs);
          const resolved = resolveParameter(param, spec);
          if (resolved !== param) {
            collectRefs(resolved, refs);
          }
          return typeof resolved?.name === 'string' ? resolved.name : '';
        })
        .filter(Boolean);

      const searchableParts = [
        endpoint.path,
        endpoint.operationId || '',
        endpoint.summary || '',
        endpoint.operation.description || '',
        ...endpoint.tags,
        ...paramNames,
        ...refs,
      ].map((part) => String(part).toLowerCase());

      return queryTokens.every((token) =>
        searchableParts.some((part) => part.includes(token))
      );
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
    const paths =
      spec.paths && typeof spec.paths === 'object' ? spec.paths : {};
    const pathItem = Object.hasOwn(paths, targetPath)
      ? resolvePathItem(paths[targetPath], spec)
      : undefined;

    if (!pathItem || typeof pathItem !== 'object') {
      const normalized = targetPath.toLowerCase();
      const suggestions = Object.keys(paths)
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

    const matchedMethodKey = HTTP_METHODS.has(targetMethod)
      ? Object.keys(pathItem).find((key) => key.toLowerCase() === targetMethod)
      : undefined;
    const operation = matchedMethodKey ? pathItem[matchedMethodKey] : undefined;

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
    const schemas =
      spec.components?.schemas && typeof spec.components.schemas === 'object'
        ? spec.components.schemas
        : {};

    let matchedName = requestedName;
    if (!Object.hasOwn(schemas, matchedName)) {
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
    const refPath = `#/components/schemas/${escapePointerSegment(matchedName)}`;
    const resolved = resolveRefs
      ? resolveRefsInValue(schema, spec, new Set([refPath]), 0, 0)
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
      url: openapiUrl,
      openapi: spec.openapi || spec.swagger || null,
      title: spec.info?.title || null,
      version: spec.info?.version || null,
      endpointCount: endpoints.length,
      schemaCount,
      tagCount: tags.length,
      fetchedAt: new Date(cachedAt || nowImpl()).toISOString(),
    };
  };

  const executeTool = async (name, args) => {
    const safeArgs =
      args && typeof args === 'object' && !Array.isArray(args) ? args : {};
    switch (name) {
      case 'list_endpoints':
        return { isError: false, payload: await handleListEndpoints(safeArgs) };
      case 'search_endpoints':
        return {
          isError: false,
          payload: await handleSearchEndpoints(safeArgs),
        };
      case 'get_endpoint':
        return handleGetEndpoint(safeArgs);
      case 'list_schemas':
        return { isError: false, payload: await handleListSchemas(safeArgs) };
      case 'get_schema':
        return handleGetSchema(safeArgs);
      case 'refresh_spec':
        return { isError: false, payload: await handleRefreshSpec() };
      default:
        return {
          isError: true,
          payload: { error: `Unknown tool: ${name}` },
        };
    }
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
    if (!message || typeof message !== 'object' || Array.isArray(message)) {
      return;
    }

    const hasId = Object.hasOwn(message, 'id');
    const { id, method, params } = message;

    // Notifications have no id and must not receive a response.
    if (!hasId) {
      return;
    }

    if (typeof method !== 'string' || !method) {
      sendError(id, -32600, 'Invalid Request: missing method.');
      return;
    }

    try {
      if (method === 'initialize') {
        const requestedVersion =
          typeof params?.protocolVersion === 'string'
            ? params.protocolVersion
            : '';
        const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(
          requestedVersion
        )
          ? requestedVersion
          : SUPPORTED_PROTOCOL_VERSIONS[0];

        sendResult(id, {
          protocolVersion,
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
        const rawArgs = params?.arguments;
        if (typeof toolName !== 'string' || !toolName) {
          sendError(id, -32602, 'Invalid params: missing tool name.');
          return;
        }
        if (
          rawArgs !== undefined &&
          (rawArgs === null ||
            typeof rawArgs !== 'object' ||
            Array.isArray(rawArgs))
        ) {
          sendError(
            id,
            -32602,
            'Invalid params: tool arguments must be a JSON object.'
          );
          return;
        }
        const toolArgs = rawArgs ?? {};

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

  return {
    fetchSpec,
    executeTool,
    handleMessage,
    sendError,
  };
};

const isMainModule = () => {
  if (!process.argv[1]) {
    return false;
  }

  try {
    return (
      pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url
    );
  } catch {
    return (
      pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
    );
  }
};

const startStdioServer = () => {
  const server = createOpenApiMcpServer();
  let buffer = '';

  const processLine = (rawLine) => {
    const line = rawLine.replace(/\r$/, '').trim();
    if (line.length === 0) {
      return;
    }

    try {
      const parsed = JSON.parse(line);
      void server.handleMessage(parsed);
    } catch (parseError) {
      const errorMessage =
        parseError instanceof Error ? parseError.message : String(parseError);
      server.sendError(null, -32700, `Parse error: ${errorMessage}`);
    }
  };

  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    buffer += chunk;

    let newlineIndex = buffer.indexOf('\n');
    while (newlineIndex !== -1) {
      const rawLine = buffer.slice(0, newlineIndex);
      buffer = buffer.slice(newlineIndex + 1);
      processLine(rawLine);
      newlineIndex = buffer.indexOf('\n');
    }
  });

  process.stdin.on('end', () => {
    if (buffer.length > 0) {
      const trailing = buffer;
      buffer = '';
      processLine(trailing);
    }
  });

  process.stdin.on('error', (err) => {
    process.stderr.write(`ordero-openapi stdin error: ${err.message}\n`);
  });

  process.stdout.on('error', (err) => {
    if (err && typeof err === 'object' && err.code === 'EPIPE') {
      return;
    }
    process.stderr.write(`ordero-openapi stdout error: ${err.message}\n`);
  });
};

if (isMainModule()) {
  startStdioServer();
}
