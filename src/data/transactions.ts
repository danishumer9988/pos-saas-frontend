import type { Sale, SaleReturn, StockMovement } from '../types/domain';

export const sales: Sale[] = [];
export const NEXT_INVOICE_NUMBER = 1;
export const saleReturns: SaleReturn[] = [];
export const stockMovements: StockMovement[] = [];

export const monthlyRevenue: {
  month: string;
  revenue: number;
  profit: number;
  expenses: number;
}[] = [];