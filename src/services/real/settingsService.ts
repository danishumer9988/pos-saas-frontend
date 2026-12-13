import { http } from './http';
import type { AppSettings } from '../../types/domain';

export const settingsService = {
  get(): Promise<AppSettings> {
    return http.get<AppSettings>('/settings');
  },

  update(patch: Partial<AppSettings>): Promise<AppSettings> {
    return http.patch<AppSettings>('/settings', patch);
  },
};