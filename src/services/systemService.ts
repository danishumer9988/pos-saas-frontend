import { http } from './real/http';
import { settingsService } from './settingsService';
import type { AppNotification, AppSettings, AuditLogEntry } from '../types/domain';

export const systemService = {
  getSettings(): Promise<AppSettings> { return settingsService.get(); },
  updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> { return settingsService.update(patch); },
  async listNotifications(filter = 'all'): Promise<AppNotification[]> {
    const res = await http.get<any>('/notifications', { query: { filter } });
    return Array.isArray(res) ? res : res.rows ?? [];
  },
  markNotificationRead(id: string, read = true): Promise<AppNotification> { return http.patch<AppNotification>(`/notifications/${id}`, { read }); },
  async markAllNotificationsRead(): Promise<AppNotification[]> {
    await http.patch('/notifications/read-all', {});
    return this.listNotifications('all');
  },
  async listAuditLogs(filters: { search?: string; module?: string } = {}): Promise<AuditLogEntry[]> {
    const res = await http.get<any>('/reports/audit-logs');
    const rows = Array.isArray(res) ? res : res.results ?? [];
    return rows.map((r: any) => ({ id: r.id, createdAt: r.createdAt, userName: r.actor || 'System', role: '—', action: r.action, module: r.entityType || r.action.split('.')[0] || 'system', record: r.summary || r.entityId || '—', ip: r.ipAddress || '—' }))
      .filter((r: AuditLogEntry) => !filters.search || `${r.userName} ${r.action} ${r.record} ${r.ip}`.toLowerCase().includes(filters.search.toLowerCase()))
      .filter((r: AuditLogEntry) => !filters.module || filters.module === 'all' || r.module.toLowerCase() === filters.module.toLowerCase());
  },
  async createBackup(): Promise<{ reference: string; sizeMb: number; createdAt: string }> {
    const r = await http.post<any>('/reports/backup', { label: 'Manual snapshot' });
    return { reference: r.id, sizeMb: 0, createdAt: r.createdAt };
  },
};
