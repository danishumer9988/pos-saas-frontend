import { env } from '../config/env';
import { authService as realAuth } from './real/authService';
import { authService as mockAuth } from './mock/authService';

export const authService = env.useMock ? mockAuth : realAuth;

export interface PasswordRule {
  label: string;
  passed: boolean;
}

export function passwordRules(password: string): PasswordRule[] {
  return [
    { label: 'At least 8 characters', passed: password.length >= 8 },
    { label: 'One uppercase letter', passed: /[A-Z]/.test(password) },
    { label: 'One lowercase letter', passed: /[a-z]/.test(password) },
    { label: 'One number', passed: /\d/.test(password) },
    { label: 'One symbol', passed: /[^A-Za-z0-9]/.test(password) },
  ];
}

export function passwordIssues(password: string): string[] {
  return passwordRules(password).filter((r) => !r.passed).map((r) => r.label);
}

export const DEMO_CREDENTIALS = { username: 'bilal.admin', password: 'pos1234' };
