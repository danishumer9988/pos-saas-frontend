import { request } from './transport';
import type { DashboardData, RangeKey } from '../real/reportsService';

export const reportsService = {
  getDashboard(_range: RangeKey): Promise<DashboardData> {
    return request({ path: '/reports/dashboard', resolve: () => ({} as DashboardData) });
  },
  salesReport(_params: any): Promise<any[]> {
    return request({ path: '/reports/sales', resolve: () => [] });
  },
  inventoryReport(_view: string): Promise<any[]> {
    return request({ path: '/reports/inventory', resolve: () => [] });
  },
  purchaseReport(_params: any): Promise<any[]> {
    return request({ path: '/reports/purchases', resolve: () => [] });
  },
  profitReport(_params: any): Promise<any[]> {
    return request({ path: '/reports/profit', resolve: () => [] });
  },
  taxReport(_params: any): Promise<any[]> {
    return request({ path: '/reports/tax', resolve: () => [] });
  }
};