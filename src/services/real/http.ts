import { env } from '../../config/env';
import { ApiError, NetworkError, type HttpMethod } from '../transport';

let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

let refreshPromise: Promise<void> | null = null;

async function runRefresh(): Promise<void> {
  const response = await fetch(`${env.apiUrl}/auth/refresh/`, {
    method: 'POST',
    credentials: 'include',
  });
  if (!response.ok) throw new ApiError(response.status, 'Session expired.');
  const data = (await response.json()) as { access_token?: string };
  accessToken = data.access_token ?? null;
}

function refreshOnce(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = runRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  query?: object;
  signal?: AbortSignal;
  headers?: Record<string, string>;
  idempotencyKey?: string;
  retryOn401?: boolean;
}

/**
 * Every Django route ends with a slash. Trailing slash is enforced here so
 * callers never have to remember it and APPEND_SLASH never 500s a POST.
 */
function buildUrl(path: string, query?: object): string {
  let normalized = path.startsWith('/') ? path : `/${path}`;
  if (!normalized.endsWith('/')) normalized = `${normalized}/`;
  const url = new URL(`${env.apiUrl}${normalized}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

function parseBody(text: string): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

async function execute<T>(path: string, options: RequestOptions): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', ...options.headers };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (accessToken) headers['Authorization'] = `Bearer ${accessToken}`;
  if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey;

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      credentials: 'include',
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new NetworkError();
  }

  if (response.status === 401 && options.retryOn401 !== false) {
    try {
      await refreshOnce();
    } catch {
      throw new ApiError(401, 'Session expired. Please sign in again.');
    }
    return execute<T>(path, { ...options, retryOn401: false });
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const data = parseBody(text);

  if (!response.ok) {
    const record = data && typeof data === 'object' ? data as Record<string, unknown> : undefined;
    const detail = record?.detail;
    const message = typeof detail === 'string'
      ? detail
      : typeof record?.message === 'string'
        ? record.message
        : `Request failed (${response.status}).`;
    const rawFieldErrors = record?.field_errors && typeof record.field_errors === 'object'
      ? record.field_errors as Record<string, unknown>
      : record && !('detail' in record) && !('message' in record) ? record : undefined;
    const fieldErrors: Record<string, string | string[]> | undefined = rawFieldErrors
      ? Object.fromEntries(Object.entries(rawFieldErrors).map(([field, value]) => {
          const messages = Array.isArray(value) ? value : [value];
          return [field, messages.flatMap((entry) => {
            if (typeof entry === 'string') return [entry];
            if (entry && typeof entry === 'object' && 'string' in entry && typeof (entry as { string: unknown }).string === 'string') return [(entry as { string: string }).string];
            return [];
          })];
        }).filter(([, value]) => Array.isArray(value) && value.length > 0))
      : undefined;
    throw new ApiError(response.status, message, fieldErrors);
  }

  return data as T;
}

export const http = {
  get: <T>(path: string, options: Omit<RequestOptions, 'method' | 'body'> = {}) =>
    execute<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options: Omit<RequestOptions, 'method' | 'body'> = {}) =>
    execute<T>(path, { ...options, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown, options: Omit<RequestOptions, 'method' | 'body'> = {}) =>
    execute<T>(path, { ...options, method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown, options: Omit<RequestOptions, 'method' | 'body'> = {}) =>
    execute<T>(path, { ...options, method: 'PUT', body }),
  delete: <T>(path: string, options: Omit<RequestOptions, 'method' | 'body'> = {}) =>
    execute<T>(path, { ...options, method: 'DELETE' }),
};