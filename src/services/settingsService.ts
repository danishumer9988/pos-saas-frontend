import { env } from '../config/env';
import { settingsService as realSettings } from './real/settingsService';
import { settingsService as mockSettings } from './mock/settingsService';

export const settingsService = env.useMock ? mockSettings : realSettings;