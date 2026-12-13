import { http } from './http';
import type { Sale } from '../../types/domain';

export type RangeKey = 'today' | '7d' | '30d' | '12m';
export interface KpiValue { key: string; label: string; value: number; previous: number; format: 'money' | 'number'; trend: number[]; hint?: string; }
export interface DashboardData { kpis: KpiValue[]; salesSeries: {label:string;revenue:number;transactions:number}[]; categoryBreakdown:{name:string;value:number}[]; paymentBreakdown:{name:string;value:number}[]; topProducts:{name:string;sku:string;quantity:number;revenue:number}[]; topCustomers:{name:string;total:number}[]; recentSales: Sale[]; lowStock:{id:string;name:string;sku:string;stock:number;reorderLevel:number;unit:string}[]; }
const rangeParams = (p: any) => ({ startDate: p.from, endDate: p.to, range: p.range, counterId: p.counterId });
export const reportsService = {
  getDashboard(range: RangeKey = '7d', counterId?: string): Promise<DashboardData> { return http.get<DashboardData>('/reports/dashboard', { query: { range, counterId } }); },
  async salesReport(params: any): Promise<any[]> { const res = await http.get<any>('/reports/sales', { query: { ...rangeParams(params), groupBy: params.groupBy } }); return (res.rows ?? []).map((r:any) => ({label:r.label,transactions:Number(r.transactions||0),quantity:Number(r.quantity||0),revenue:Number(r.revenue||0)})); },
  async inventoryReport(_view: string): Promise<any[]> { const res = await http.get<any>('/reports/inventory'); return (res.rows ?? []).map((r:any) => ({id:r.id,name:r.name,sku:r.sku,stock:Number(r.stock||0),costValue:Number(r.stock||0)*Number(r.cost_price||0),retailValue:Number(r.stock||0)*Number(r.sale_price||0),unit:r.unit})); },
  async purchaseReport(params: any): Promise<any[]> { const res = await http.get<any>('/reports/purchases', { query: rangeParams(params) }); return (res.rows ?? []).map((r:any) => ({label:r.purchase_no,supplier:r.supplier_name,total:Number(r.total||0),paid:Number(r.paid||0),due:Number(r.due||0),orders:1,status:r.status,date:r.date})); },
  async profitReport(params: any): Promise<any[]> { const res = await http.get<any>('/reports/profit', { query: rangeParams(params) }); const s=res.summary ?? {}; return [{label:`${res.period?.startDate ?? ''} – ${res.period?.endDate ?? ''}`,revenue:Number(s.revenue||0),cost:Number(s.estimatedCostOfGoods||0),expenses:Number(s.expenses||0),grossProfit:Number(s.estimatedGrossProfit||0),netProfit:Number(s.estimatedNetProfit||0)}]; },
  async taxReport(params: any): Promise<any[]> { const res = await http.get<any>('/reports/tax', { query: rangeParams(params) }); return (res.rates ?? []).map((r:any) => ({label:`${r.tax_rate}%`,taxableAmount:Number(r.taxable_sales||0),taxCollected:Number(r.tax_amount||0),invoices:1})); }
};
