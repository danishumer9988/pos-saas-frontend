import { http } from './real/http';
import type { Sale, SaleReturn } from '../types/domain';

export const salesService = {
  async listOrders(params?: Record<string, string | number | undefined>): Promise<any[]> {
    const res: any = await http.get<any>('/orders', { query: params });
    if (Array.isArray(res)) return res;
    if (res && Array.isArray(res.rows)) return res.rows;
    return [];
  },

  async getOrder(id: string): Promise<any> {
    return http.get<any>(`/orders/${id}`);
  },

  async createOrder(payload: any): Promise<any> {
    return http.post<any>('/orders', payload);
  },

  async updateOrder(id: string, payload: any): Promise<any> {
    return http.patch<any>(`/orders/${id}`, payload);
  },

  async cancelOrder(id: string, reason = ''): Promise<any> {
    return http.post<any>(`/orders/${id}/cancel`, { reason });
  },

  async listSales(params?: Record<string, string | number | undefined>): Promise<Sale[]> {
    const res = await http.get<Sale[] | { rows: Sale[] }>('/sales', { query: params });
    return Array.isArray(res) ? res : (res?.rows ?? []);
  },

  async getSale(id: string): Promise<Sale> {
    return http.get<Sale>(`/sales/${id}`);
  },

  async listReturns(params?: Record<string, string | number | undefined>): Promise<SaleReturn[]> {
    const res = await http.get<SaleReturn[] | { rows: SaleReturn[] }>('/returns', { query: params });
    return Array.isArray(res) ? res : (res?.rows ?? []);
  },

  async createReturn(payload: any): Promise<SaleReturn> {
    return http.post<SaleReturn>('/returns', payload);
  },
};