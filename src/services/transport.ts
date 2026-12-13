// Shared transport types and the error class hierarchy. Error classes live in
// `errors.ts` so that `mock/transport.ts` and `real/http.ts` can import them
// without creating a cycle through this file.
import { ApiError, NetworkError, toUserMessage, type FieldErrors } from './errors';

export { ApiError, NetworkError, toUserMessage };
export type { FieldErrors };

// TEMPORARY SHIM. The six legacy services (catalog, ops, parties, reports,
// sales, system) still import `request` from this module. They are migrated
// one at a time to their own `real/` implementation and this re-export is
// deleted with the last one. In production builds `env.useMock` is false, so
// `request` is never called; the bundle cost of the shim is negligible.
export { request, setNetworkEnabled, isNetworkEnabled } from './mock/transport';

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface Paginated<T> {
  rows: T[];
  total: number;
  page: number;
  page_size: number;
}
