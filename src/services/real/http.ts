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
  // With VITE_API_URL=/api this is a same-origin call (relative URL), so
  // the SameSite=Lax refresh cookie is sent. With an absolute VITE_API_URL
  // (dev: http://localhost:8000/api) it's cross-origin but same-site.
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
 *
 * Supports two VITE_API_URL shapes:
 *  - Absolute (dev): http://localhost:8000/api → returns full https/http URL.
 *  - Relative (prod with Vercel rewrite): /api → returns a same-origin path
 *    so fetch resolves against the current origin, no CORS preflight, and
 *    SameSite=Lax cookies are sent.
 */
function buildUrl(path: string, query?: object): string {
  let normalized = path.startsWith('/') ? path : `/${path}`;
  if (!normalized.endsWith('/')) normalized = `${normalized}/`;
  const combined = `${env.apiUrl}${normalized}`;
  const isAbsolute = /^https?:\/\//i.test(combined);
  const url = isAbsolute
    ? new URL(combined)
    : new URL(combined, window.location.origin);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    }
  }
  // Keep the request relative in the browser when the base URL is relative —
  // this is what makes the Vercel rewrite behave as a same-origin call.
  return isAbsolute ? url.toString() : `${url.pathname}${url.search}`;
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
    const message =
      data &&
      typeof data === 'object' &&
      'detail' in data &&
      typeof (data as { detail: unknown }).detail === 'string'
        ? (data as { detail: string }).detail
        : `Request failed (${response.status}).`;
    const fieldErrors =
      data && typeof data === 'object' && 'field_errors' in data
        ? (data as { field_errors: Record<string, string | string[]> }).field_errors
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