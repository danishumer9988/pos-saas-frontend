import { request } from './transport';
import { store } from '../store';
import type { AppSettings } from '../../types/domain';

export const settingsService = {
  get(): Promise<AppSettings> {
    return request({
      path: '/settings',
      resolve: () => JSON.parse(JSON.stringify(store.settings)) as AppSettings,
    });
  },

  update(patch: Partial<AppSettings>): Promise<AppSettings> {
    return request({
      method: 'PATCH',
      path: '/settings',
      resolve: () => {
        store.settings = { ...store.settings, ...patch } as AppSettings;
        return JSON.parse(JSON.stringify(store.settings)) as AppSettings;
      },
    });
  },
};