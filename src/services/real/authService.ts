import { http, setAccessToken } from './http';
import type { AuthUser, SignupPayload, ProfileUpdatePayload } from '../auth-types';

interface LoginResponse {
  access_token: string;
  user: AuthUser;
}

export const authService = {
  async signup(payload: SignupPayload): Promise<AuthUser> {
    const res = await http.post<LoginResponse>('/auth/signup', {
      company_name: payload.companyName,
      full_name: payload.fullName,
      email: payload.email,
      password: payload.password,
    });
    setAccessToken(res.access_token);
    return res.user;
  },

  async login(payload: {
    identifier: string;
    password: string;
    remember: boolean;
  }): Promise<AuthUser> {
    const res = await http.post<LoginResponse>('/auth/login', {
      email: payload.identifier,
      password: payload.password,
      remember: payload.remember,
    });
    setAccessToken(res.access_token);
    return res.user;
  },

  async refresh(): Promise<AuthUser> {
    const res = await http.post<LoginResponse>('/auth/refresh', undefined, {
      retryOn401: false,
    });
    setAccessToken(res.access_token);
    return res.user;
  },

  async me(): Promise<AuthUser> {
    return http.get<AuthUser>('/auth/me');
  },

  async updateProfile(payload: ProfileUpdatePayload): Promise<AuthUser> {
    return http.patch<AuthUser>('/auth/me', payload);
  },

  async logout(): Promise<void> {
    try {
      await http.post<void>('/auth/logout');
    } finally {
      setAccessToken(null);
    }
  },

  async requestPasswordReset(email: string): Promise<{ sentTo: string }> {
    return http.post<{ sentTo: string }>('/auth/forgot-password', { email });
  },

  async resetPassword(payload: { password: string; confirm: string }): Promise<void> {
    await http.post<void>('/auth/reset-password', payload);
  },

  async verifyTwoFactor(code: string): Promise<void> {
    await http.post<void>('/auth/two-factor', { code });
  },
};