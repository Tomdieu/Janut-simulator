/**
 * HTTP request node support: request building, safety checks, redaction and
 * execution with a timeout.
 *
 * Security notes:
 *  - The scene stores only a credential reference, never a secret.
 *  - Secrets are resolved at run time from the browser credential store.
 *  - Request headers are never logged; response headers are redacted.
 *  - Localhost and private network targets are blocked before any request.
 *  - Mock mode returns a configured response without using the network.
 */

import {
  HttpKeyValue,
  HttpMethod,
  HttpMockConfig,
  HttpRequestConfig,
  HttpRequestNode,
  HttpResponseFormat,
} from '../types/flow';
import { ExprContext, interpolateTemplate, isValidVariableName } from './expression.js';
import { getHttpCredential } from '../lib/credentials.js';

export const DEFAULT_HTTP_TIMEOUT_MS = 10000;
export const MIN_HTTP_TIMEOUT_MS = 1000;
export const MAX_HTTP_TIMEOUT_MS = 60000;
/** Characters of a response body shown in the step record. */
export const MAX_LOG_BODY_CHARS = 4000;
/** Largest body text that is parsed and exposed to later nodes. */
export const MAX_BODY_BYTES = 200_000;

const SENSITIVE_HEADER_NAMES = [
  'authorization',
  'proxy-authorization',
  'cookie',
  'set-cookie',
  'x-api-key',
  'api-key',
  'x-auth-token',
  'x-csrf-token',
  'x-amz-security-token',
];

const SENSITIVE_QUERY_KEYS = [
  'token',
  'access_token',
  'api_key',
  'apikey',
  'key',
  'secret',
  'password',
  'signature',
  'sig',
  'auth',
];

export type HttpFailureKind =
  | 'invalid_configuration'
  | 'unsafe_url'
  | 'missing_credential'
  | 'timeout'
  | 'network'
  | 'invalid_response';

export interface HttpExecutionError {
  kind: HttpFailureKind;
  message: string;
}

export interface HttpTransportRequest {
  url: string;
  method: HttpMethod;
  headers: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
}

export interface HttpTransportResponse {
  status: number;
  statusText?: string;
  headers?: Record<string, string>;
  text: string;
}

/** Injectable transport, so tests can run without a network. */
export type HttpTransport = (request: HttpTransportRequest) => Promise<HttpTransportResponse>;

export interface PreparedHttpRequest {
  nodeId: string;
  method: HttpMethod;
  /** Full URL, including query parameters. Never logged as-is. */
  url: string;
  /** URL with sensitive query values masked. Safe for logs. */
  displayUrl: string;
  headers: Record<string, string>;
  headerNames: string[];
  body?: string;
  timeoutMs: number;
  responseFormat: HttpResponseFormat;
  responseVariable: string;
  failOnHttpError: boolean;
  mocked: boolean;
  mock?: HttpMockConfig;
}

export interface HttpExecutionResult {
  executed: boolean;
  mocked: boolean;
  ok: boolean;
  status: number | null;
  statusText?: string;
  durationMs: number;
  /** Response headers, with secrets masked. */
  headers: Record<string, string>;
  /** Body text for display, truncated and redacted. */
  bodyText?: string;
  /** Parsed body exposed to later nodes (JSON when possible, else text). */
  body?: unknown;
  error?: HttpExecutionError;
  displayUrl: string;
  method: HttpMethod;
}

export interface HttpRuntimeOptions {
  transport?: HttpTransport;
  credentials?: (ref: string) => string | null;
  allowPrivateNetwork?: boolean;
  forceMock?: boolean;
}

export function normalizeHttpConfig(raw: Partial<HttpRequestConfig> | undefined): HttpRequestConfig {
  const config = raw || {};
  const mock = config.mock || { enabled: false, status: 200, body: '' };
  return {
    method: (config.method || 'GET') as HttpMethod,
    url: config.url || '',
    headers: Array.isArray(config.headers) ? config.headers : [],
    queryParams: Array.isArray(config.queryParams) ? config.queryParams : [],
    bodyMode: config.bodyMode || 'none',
    body: config.body || '',
    auth: config.auth || { mode: 'none' },
    timeoutMs: Number(config.timeoutMs) || DEFAULT_HTTP_TIMEOUT_MS,
    responseFormat: (config.responseFormat || 'auto') as HttpResponseFormat,
    responseVariable: config.responseVariable || 'response',
    mock: {
      enabled: Boolean(mock.enabled),
      status: Number(mock.status) || 200,
      body: mock.body || '',
      delayMs: Math.max(0, Number(mock.delayMs) || 0),
    },
    failOnHttpError: Boolean(config.failOnHttpError),
  };
}

export function isEnabledEntry(entry: HttpKeyValue): boolean {
  return Boolean(entry && entry.key && entry.key.trim()) && entry.enabled !== false;
}

const PRIVATE_HOST_PATTERNS: RegExp[] = [
  /^localhost$/i,
  /\.localhost$/i,
  /^0\.0\.0\.0$/,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^100\.(6[4-9]|[7-9]\d|1[0-1]\d|12[0-7])\./,
  /^\[?::1\]?$/,
  /^\[?fc[0-9a-f]{2}:/i,
  /^\[?fd[0-9a-f]{2}:/i,
  /^\[?fe80:/i,
  /\.local$/i,
  /\.internal$/i,
  /^metadata\./i,
];

/**
 * Blocks non-HTTP schemes, embedded credentials, localhost and private network
 * addresses. This prevents the simulation from probing internal services.
 */
export function checkUrlSafety(
  rawUrl: string,
  options?: { allowPrivateNetwork?: boolean }
): { ok: true; url: string } | { ok: false; reason: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, reason: 'The URL is not valid. Use a full address such as https://api.example.com/items.' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, reason: `Only http:// and https:// URLs are allowed (got ${parsed.protocol}).` };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: 'Put credentials in the Auth settings, not in the URL.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (!host) {
    return { ok: false, reason: 'The URL has no host name.' };
  }
  if (options?.allowPrivateNetwork) return { ok: true, url: parsed.toString() };

  if (PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(host))) {
    return {
      ok: false,
      reason: `Requests to localhost or a private network address are blocked (${host}). Use a public API or turn on mock mode.`,
    };
  }
  return { ok: true, url: parsed.toString() };
}

export function isSensitiveHeaderName(name: string): boolean {
  return SENSITIVE_HEADER_NAMES.includes(name.trim().toLowerCase());
}

export function redactHeaders(headers: Record<string, string> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  Object.entries(headers || {}).forEach(([key, value]) => {
    out[key] = isSensitiveHeaderName(key) && value ? '***' : value;
  });
  return out;
}

const SECRET_PATTERNS: Array<[RegExp, string]> = [
  [/(bearer\s+)[A-Za-z0-9._~+/=-]{6,}/gi, '$1***'],
  [/("(?:password|passwd|secret|token|access_token|api_key|apikey|authorization)"\s*:\s*)"[^"]*"/gi, '$1"***"'],
];

/** Masks token-like values in a URL or body before it is stored in a step record. */
export function redactText(text: string): string {
  let out = text;
  SECRET_PATTERNS.forEach(([pattern, replacement]) => {
    out = out.replace(pattern, replacement);
  });
  return out;
}

/** Masks sensitive query parameter values so a logged URL is safe to read. */
export function sanitizeUrlForLog(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.forEach((value, key) => {
      if (value && SENSITIVE_QUERY_KEYS.includes(key.toLowerCase())) {
        parsed.searchParams.set(key, '***');
      }
    });
    return redactText(parsed.toString());
  } catch {
    return redactText(rawUrl);
  }
}

function toBase64(input: string): string {
  try {
    if (typeof btoa === 'function') return btoa(input);
  } catch {
    // fall through to the manual encoder
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < input.length; i += 3) {
    const a = input.charCodeAt(i);
    const b = input.charCodeAt(i + 1);
    const c = input.charCodeAt(i + 2);
    const triplet = (a << 16) | ((Number.isNaN(b) ? 0 : b) << 8) | (Number.isNaN(c) ? 0 : c);
    out += alphabet[(triplet >> 18) & 63];
    out += alphabet[(triplet >> 12) & 63];
    out += Number.isNaN(b) ? '=' : alphabet[(triplet >> 6) & 63];
    out += Number.isNaN(c) ? '=' : alphabet[triplet & 63];
  }
  return out;
}

export function nodeToConfig(node: HttpRequestNode): HttpRequestConfig {
  return normalizeHttpConfig(node.request);
}

/**
 * Builds the outgoing request from the node settings and the run context.
 * Dynamic values use the same {{expr}} syntax as other text fields.
 */
export function buildHttpRequest(
  node: HttpRequestNode,
  config: HttpRequestConfig,
  ctx: ExprContext,
  options?: HttpRuntimeOptions
): { ok: true; request: PreparedHttpRequest } | { ok: false; error: HttpExecutionError } {
  const mocked = Boolean(config.mock.enabled || options?.forceMock);

  const rawUrl = interpolateTemplate(config.url, ctx).trim();
  if (!rawUrl) {
    return { ok: false, error: { kind: 'invalid_configuration', message: 'The URL is empty. Set the request address.' } };
  }

  const safety = checkUrlSafety(rawUrl, { allowPrivateNetwork: options?.allowPrivateNetwork });
  if (!safety.ok) {
    return { ok: false, error: { kind: 'unsafe_url', message: safety.reason } };
  }

  let url: URL;
  try {
    url = new URL(safety.url);
  } catch {
    return { ok: false, error: { kind: 'invalid_configuration', message: 'The URL is not valid.' } };
  }

  config.queryParams.filter(isEnabledEntry).forEach((entry) => {
    const value = interpolateTemplate(entry.value, ctx);
    url.searchParams.append(entry.key.trim(), value);
  });

  const headers: Record<string, string> = {};
  for (const entry of config.headers.filter(isEnabledEntry)) {
    const name = entry.key.trim();
    if (isSensitiveHeaderName(name)) {
      return {
        ok: false,
        error: {
          kind: 'invalid_configuration',
          message: `Do not put secrets in the "${name}" header. Use the Auth settings with a credential reference.`,
        },
      };
    }
    headers[name] = interpolateTemplate(entry.value, ctx);
  }

  if (config.auth.mode !== 'none') {
    const ref = (config.auth.credentialRef || '').trim();
    if (!ref) {
      return {
        ok: false,
        error: { kind: 'missing_credential', message: 'Choose a credential reference for this request.' },
      };
    }
    const resolve = options?.credentials || getHttpCredential;
    const secret = resolve(ref);
    if (!secret) {
      return {
        ok: false,
        error: {
          kind: 'missing_credential',
          message: `No secret is stored for "${ref}" in this browser. Add it in the node settings.`,
        },
      };
    }
    if (config.auth.mode === 'bearer') {
      headers['Authorization'] = `Bearer ${secret}`;
    } else if (config.auth.mode === 'basic') {
      headers['Authorization'] = `Basic ${toBase64(`${config.auth.username || ''}:${secret}`)}`;
    } else {
      headers[config.auth.headerName?.trim() || 'X-Api-Key'] = secret;
    }
  }

  let body: string | undefined;
  if (config.bodyMode !== 'none') {
    if (config.method === 'GET' || config.method === 'DELETE') {
      return {
        ok: false,
        error: {
          kind: 'invalid_configuration',
          message: `A ${config.method} request cannot carry a body. Use POST, PUT or PATCH.`,
        },
      };
    }
    const rendered = interpolateTemplate(config.body || '', ctx);
    if (config.bodyMode === 'json') {
      try {
        JSON.parse(rendered || '{}');
      } catch {
        return {
          ok: false,
          error: { kind: 'invalid_configuration', message: 'The request body is not valid JSON.' },
        };
      }
      if (!Object.keys(headers).some((k) => k.toLowerCase() === 'content-type')) {
        headers['Content-Type'] = 'application/json';
      }
    } else if (config.bodyMode === 'form') {
      if (!Object.keys(headers).some((k) => k.toLowerCase() === 'content-type')) {
        headers['Content-Type'] = 'application/x-www-form-urlencoded';
      }
    } else if (!Object.keys(headers).some((k) => k.toLowerCase() === 'content-type')) {
      headers['Content-Type'] = 'text/plain';
    }
    body = rendered;
  }

  return {
    ok: true,
    request: {
      nodeId: node.id,
      method: config.method,
      url: url.toString(),
      displayUrl: sanitizeUrlForLog(url.toString()),
      headers,
      headerNames: Object.keys(headers).sort(),
      body,
      timeoutMs: Math.min(
        MAX_HTTP_TIMEOUT_MS,
        Math.max(MIN_HTTP_TIMEOUT_MS, Number(config.timeoutMs) || DEFAULT_HTTP_TIMEOUT_MS)
      ),
      responseFormat: config.responseFormat,
      responseVariable: isValidVariableName(config.responseVariable || '')
        ? config.responseVariable
        : 'response',
      failOnHttpError: Boolean(config.failOnHttpError),
      mocked,
      mock: mocked ? config.mock : undefined,
    },
  };
}

function parseBody(
  text: string,
  format: HttpResponseFormat
): { ok: true; value: unknown } | { ok: false; message: string } {
  const trimmed = text.trim();
  if (format === 'text') return { ok: true, value: text };
  if (!trimmed) return { ok: true, value: format === 'json' ? null : '' };
  try {
    return { ok: true, value: JSON.parse(trimmed) };
  } catch {
    if (format === 'json') {
      return { ok: false, message: 'The response is not valid JSON.' };
    }
    return { ok: true, value: text };
  }
}

function headersToRecord(headers: Headers | Record<string, string> | undefined): Record<string, string> {
  if (!headers) return {};
  if (typeof (headers as Headers).forEach === 'function' && typeof (headers as any).get === 'function') {
    const out: Record<string, string> = {};
    (headers as Headers).forEach((value, key) => {
      out[key] = value;
    });
    return out;
  }
  return { ...(headers as Record<string, string>) };
}

export const defaultFetchTransport: HttpTransport = async (request) => {
  const res = await fetch(request.url, {
    method: request.method,
    headers: request.headers,
    body: request.body,
    signal: request.signal,
    redirect: 'follow',
  });
  const text = await res.text();
  return {
    status: res.status,
    statusText: res.statusText,
    headers: headersToRecord(res.headers),
    text,
  };
};

/**
 * Runs a prepared request. Never throws: errors come back as a result so the
 * engine can record a failed step and keep the run moving.
 */
export async function executeHttpRequest(
  request: PreparedHttpRequest,
  options?: HttpRuntimeOptions
): Promise<HttpExecutionResult> {
  const startedAt = Date.now();

  if (request.mocked) {
    const mock = request.mock || { enabled: true, status: 200, body: '' };
    if (mock.delayMs) {
      await new Promise((resolve) => setTimeout(resolve, Math.min(5000, mock.delayMs!)));
    }
    const parsed = parseBody(mock.body || '', request.responseFormat);
    const bodyText = redactText((mock.body || '').slice(0, MAX_LOG_BODY_CHARS));
    const status = Number(mock.status) || 200;
    const error = !parsed.ok
      ? { kind: 'invalid_response' as HttpFailureKind, message: parsed.message }
      : status >= 400
      ? { kind: 'network' as HttpFailureKind, message: `HTTP ${status}` }
      : undefined;
    return {
      executed: true,
      mocked: true,
      ok: status >= 200 && status < 300 && !error,
      status,
      statusText: 'Mock',
      durationMs: Date.now() - startedAt,
      headers: {},
      bodyText,
      body: parsed.ok ? parsed.value : bodyText,
      error,
      displayUrl: request.displayUrl,
      method: request.method,
    };
  }

  const transport = options?.transport || defaultFetchTransport;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller?.abort();
  }, request.timeoutMs);
  let guardTimer: ReturnType<typeof setTimeout> | undefined;

  try {
    // Second guard in case the transport ignores the abort signal.
    const timeoutGuard = new Promise<never>((_, reject) => {
      guardTimer = setTimeout(() => reject(new Error('__timeout__')), request.timeoutMs + 20);
    });

    const response = await Promise.race([
      transport({
        url: request.url,
        method: request.method,
        headers: request.headers,
        body: request.body,
        signal: controller?.signal,
      }),
      timeoutGuard,
    ]);

    const text = response.text ?? '';
    const parsed = parseBody(text.slice(0, MAX_BODY_BYTES), request.responseFormat);
    const displayText = redactText(text.slice(0, MAX_LOG_BODY_CHARS));
    return {
      executed: true,
      mocked: false,
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      statusText: response.statusText,
      durationMs: Date.now() - startedAt,
      headers: redactHeaders(headersToRecord(response.headers)),
      bodyText: displayText,
      body: parsed.ok ? parsed.value : displayText,
      error: parsed.ok
        ? undefined
        : { kind: 'invalid_response', message: parsed.message },
      displayUrl: request.displayUrl,
      method: request.method,
    };
  } catch (err: any) {
    const aborted = timedOut || err?.name === 'AbortError' || err?.message === '__timeout__';
    return {
      executed: true,
      mocked: false,
      ok: false,
      status: null,
      durationMs: Date.now() - startedAt,
      headers: {},
      displayUrl: request.displayUrl,
      method: request.method,
      error: aborted
        ? {
            kind: 'timeout',
            message: `The request timed out after ${request.timeoutMs} ms.`,
          }
        : {
            kind: 'network',
            message: 'The request failed before a response arrived. Check the URL, the network and CORS.',
          },
    };
  } finally {
    clearTimeout(timer);
    if (guardTimer) clearTimeout(guardTimer);
  }
}
