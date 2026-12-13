import { ApiError } from '../errors';
import { request } from './transport';
import { store } from '../store';
import { ROLE_PERMISSIONS } from '../../types/permissions';
import type { AuthUser, SignupPayload, ProfileUpdatePayload } from '../auth-types';

const DEMO_PASSWORD = 'pos1234';

let currentUserId: string | null = 'usr-1';

function userToAuthUser(userId: string): AuthUser {
  const employee = store.employees.find((e) => e.id === userId);
  if (!employee) throw new ApiError(404, 'User not found');
  return {
    id: employee.id,
    name: employee.name,
    username: employee.username,
    email: employee.email,
    role: employee.role,
    permissions: ROLE_PERMISSIONS[employee.role] as Record<string, string[]>,
  };
}

export const authService = {
  signup(payload: SignupPayload): Promise<AuthUser> {
    return request({
      method: 'POST',
      path: '/auth/signup',
      resolve: () => {
        if (!payload.email.includes('@')) throw new ApiError(422, 'Invalid email');
        const id = `usr-${Date.now()}`;
        store.employees = [
          {
            id,
            name: payload.fullName,
            username: payload.email.split('@')[0],
            email: payload.email,
            phone: '',
            role: 'Super Admin',
            status: 'active',
            lastActiveAt: new Date().toISOString(),
            joinedAt: new Date().toISOString(),
          },
          ...store.employees,
        ];
        currentUserId = id;
        return userToAuthUser(id);
      },
    });
  },

  login(payload: {
    identifier: string;
    password: string;
    remember: boolean;
  }): Promise<AuthUser> {
    return request({
      method: 'POST',
      path: '/auth/login',
      resolve: () => {
        const id = payload.identifier.trim().toLowerCase();
        if (!id || !payload.password) {
          throw new ApiError(422, 'Enter your email and password.');
        }
        const user = store.employees.find(
          (e) => e.username.toLowerCase() === id || e.email.toLowerCase() === id
        );
        if (!user || payload.password !== DEMO_PASSWORD) {
          throw new ApiError(401, 'Those credentials do not match our records.');
        }
        currentUserId = user.id;
        return userToAuthUser(user.id);
      },
    });
  },

  refresh(): Promise<AuthUser> {
    return request({
      method: 'POST',
      path: '/auth/refresh',
      resolve: () => {
        if (!currentUserId) throw new ApiError(401, 'No mock session');
        return userToAuthUser(currentUserId);
      },
    });
  },

  me(): Promise<AuthUser> {
    return request({
      path: '/auth/me',
      resolve: () => {
        if (!currentUserId) throw new ApiError(401, 'No mock session');
        return userToAuthUser(currentUserId);
      },
    });
  },

  updateProfile(payload: ProfileUpdatePayload): Promise<AuthUser> {
    return request({
      method: 'PATCH',
      path: '/auth/me',
      resolve: () => {
        if (!currentUserId) throw new ApiError(401, 'No mock session');
        const user = store.employees.find((e) => e.id === currentUserId);
        if (!user) throw new ApiError(404, 'User not found');
        const updated = {
          ...user,
          name: payload.name ?? user.name,
          email: payload.email ?? user.email,
        };
        store.employees = store.employees.map((e) => (e.id === currentUserId ? updated : e));
        return userToAuthUser(currentUserId);
      },
    });
  },

  logout(): Promise<void> {
    return request({
      method: 'POST',
      path: '/auth/logout',
      resolve: () => {
        currentUserId = null;
      },
    });
  },

  requestPasswordReset(email: string): Promise<{ sentTo: string }> {
    return request({
      method: 'POST',
      path: '/auth/forgot-password',
      resolve: () => ({ sentTo: email.trim().toLowerCase() }),
    });
  },

  resetPassword(): Promise<void> {
    return request({
      method: 'POST',
      path: '/auth/reset-password',
      resolve: () => undefined,
    });
  },

  verifyTwoFactor(code: string): Promise<void> {
    return request({
      method: 'POST',
      path: '/auth/two-factor',
      resolve: () => {
        if (code === '000000') throw new ApiError(401, 'Invalid code');
      },
    });
  },
};