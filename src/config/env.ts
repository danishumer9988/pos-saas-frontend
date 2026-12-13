export interface AppEnv {
  apiUrl: string;
  useMock: boolean;
  inactiveLogoutMinutes: number;
}

function readEnv(): AppEnv {
  const useMock = import.meta.env.VITE_USE_MOCK === 'true';

  if (import.meta.env.PROD && useMock) {
    throw new Error('VITE_USE_MOCK=true is forbidden in production builds.');
  }

  const rawUrl = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

  if (!useMock) {
    if (!rawUrl) throw new Error('VITE_API_URL is required when VITE_USE_MOCK is false.');
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      throw new Error(`VITE_API_URL is not a valid URL: ${rawUrl}`);
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error(`VITE_API_URL must be http or https: ${rawUrl}`);
    }
  }

  const inactiveRaw = import.meta.env.VITE_INACTIVE_LOGOUT_MINUTES;
  const inactive = inactiveRaw ? Number(inactiveRaw) : 30;

  return {
    apiUrl: rawUrl,
    useMock,
    inactiveLogoutMinutes: Number.isFinite(inactive) && inactive > 0 ? inactive : 30,
  };
}

export const env: AppEnv = readEnv();
