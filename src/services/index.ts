import { env } from '../config/env';
import { authService as realAuth } from './real/authService';
import { authService as mockAuth } from './mock/authService';

export const authService = env.useMock ? mockAuth : realAuth;
