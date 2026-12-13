import { request } from './transport';
import type { Sale, SaleReturn } from '../../types/domain';
import type { SaleFilters, CreateSalePayload } from '../real/salesService';

export const salesService = {
  listSales(_filters?: SaleFilters): Promise<Sale[]> {
    return request({ path: '/sales', resolve: () => [] });
  },
  getSale(_id: string): Promise<Sale> {
    return request({ path: '/sales/x', resolve: () => ({} as Sale) });
  },
  createSale(_payload: CreateSalePayload): Promise<Sale> {
    return request({ method: 'POST', path: '/sales', resolve: () => ({} as Sale) });
  },
  listReturns(_filters?: any): Promise<SaleReturn[]> {
    return request({ path: '/returns', resolve: () => [] });
  },
  createReturn(_payload: any): Promise<SaleReturn> {
    return request({ method: 'POST', path: '/returns', resolve: () => ({} as SaleReturn) });
  },
  listOrders(): Promise<any[]> {
    return request({ path: '/orders', resolve: () => [] });
  },
  getOrder(_id: string): Promise<any> {
    return request({ path: '/orders/x', resolve: () => ({}) });
  },
  createOrder(_payload: any): Promise<any> {
    return request({ method: 'POST', path: '/orders', resolve: () => ({}) });
  },
  updateOrder(_id: string, _payload: any): Promise<any> {
    return request({ method: 'PATCH', path: '/orders/x', resolve: () => ({}) });
  },
  cancelOrder(_id: string, _reason: string): Promise<any> {
    return request({ method: 'POST', path: '/orders/x/cancel', body: { reason: _reason }, resolve: () => ({}) });
  },
  deleteOrder(_id: string): Promise<void> {
    return request({ method: 'DELETE', path: '/orders/x', resolve: () => undefined });
  }
};