import { ApiError, NetworkError } from '../errors';

let networkEnabled = true;

export function setNetworkEnabled(enabled: boolean): void {
  networkEnabled = enabled;
}

export function isNetworkEnabled(): boolean {
  return networkEnabled;
}

export interface MockRequestConfig<T> {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  path: string;
  body?: unknown;
  resolve: () => T;
  latency?: number;
}

const READ_LATENCY = 160;
const WRITE_LATENCY = 340;

export function request<T>(config: MockRequestConfig<T>): Promise<T> {
  const method = config.method ?? 'GET';
  const latency = config.latency ?? (method === 'GET' ? READ_LATENCY : WRITE_LATENCY);

  return new Promise<T>((resolve, reject) => {
    window.setTimeout(() => {
      if (!networkEnabled) {
        reject(new NetworkError());
        return;
      }
      try {
        resolve(config.resolve());
      } catch (error) {
        if (error instanceof ApiError) reject(error);
        else reject(new ApiError(500, 'Mock request failed.'));
      }
    }, latency);
  });
}
