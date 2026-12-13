import { http } from './http';
import type { Sale, SaleStatus, PaymentPart, SaleLine, SaleReturn, ReturnLine, RefundMethod } from '../../types/domain';

export interface SaleFilters {
  search?: string;
  from?: string;
  to?: string;
  customerId?: string;
  cashierId?: string;
  method?: string;
  status?: SaleStatus | 'all';
}

export interface CreateSalePayload {
  idempotencyKey: string;
  customerId: string | null;
  customerName: string;
  customerPhone?: string;
  cashierId: string;
  cashierName: string;
  lines: SaleLine[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  payments: PaymentPart[];
  note?: string;
  orderType?: string;
  orderId?: string | null;
  counterId?: string;
}

export const salesService = {
  async listSales(filters: SaleFilters = {}): Promise<Sale[]> {
    const res = await http.get<any>('/sales', { query: filters });
    return Array.isArray(res) ? res : res.rows || [];
  },
  async getSale(idOrInvoice: string): Promise<Sale> {
    return http.get<Sale>(`/sales/${idOrInvoice}`);
  },
  async createSale(payload: CreateSalePayload): Promise<Sale> {
    return http.post<Sale>('/sales', payload);
  },
  async listReturns(filters: any = {}): Promise<SaleReturn[]> {
    const res = await http.get<any>('/returns', { query: filters });
    return Array.isArray(res) ? res : res.rows || [];
  },
  async createReturn(payload: { saleId: string; lines: ReturnLine[]; refundMethod: RefundMethod; processedBy?: string; }): Promise<SaleReturn> {
    return http.post<SaleReturn>('/returns', payload);
  },
  async listOrders(): Promise<any[]> {
    const res = await http.get<any>('/orders');
    return Array.isArray(res) ? res : res.rows || [];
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
  async cancelOrder(id: string, reason: string): Promise<any> {
    return http.post<any>(`/orders/${id}/cancel`, { reason });
  },
  async deleteOrder(id: string): Promise<void> {
    return http.delete<void>(`/orders/${id}`);
  }
};