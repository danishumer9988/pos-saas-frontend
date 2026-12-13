import { products as seedProducts, categories as seedCategories, brands as seedBrands } from '../data/catalog';
import { customers as seedCustomers } from '../data/customers';
import { suppliers as seedSuppliers } from '../data/suppliers';
import { employees as seedEmployees, type Employee } from '../data/employees';
import { sales as seedSales, saleReturns as seedReturns, stockMovements as seedMovements } from '../data/transactions';
import { purchases as seedPurchases } from '../data/purchases';
import { expenses as seedExpenses } from '../data/expenses';
import { registerSessions as seedRegisters } from '../data/registers';
import { stockCounts as seedCounts } from '../data/inventory';
import { notifications as seedNotifications } from '../data/notifications';
import { auditLogs as seedAuditLogs } from '../data/auditLogs';
import { defaultSettings } from '../data/settings';
import type {
  AppNotification,
  AppSettings,
  AuditLogEntry,
  Brand,
  Category,
  Customer,
  Expense,
  Product,
  Purchase,
  RegisterSession,
  Sale,
  SaleReturn,
  StockCount,
  StockMovement,
  Supplier } from
'../types/domain';

/**
 * In-memory database standing in for the backend. Writes performed in the UI
 * survive navigation for the length of the session but are never treated as
 * durable storage — nothing business-critical is written to localStorage.
 */
export interface Store {
  products: Product[];
  categories: Category[];
  brands: Brand[];
  customers: Customer[];
  suppliers: Supplier[];
  employees: Employee[];
  sales: Sale[];
  returns: SaleReturn[];
  purchases: Purchase[];
  expenses: Expense[];
  registers: RegisterSession[];
  movements: StockMovement[];
  counts: StockCount[];
  notifications: AppNotification[];
  auditLogs: AuditLogEntry[];
  settings: AppSettings;
}

export const store: Store = {
  products: [...seedProducts],
  categories: [...seedCategories],
  brands: [...seedBrands],
  customers: [...seedCustomers],
  suppliers: [...seedSuppliers],
  employees: [...seedEmployees],
  sales: [...seedSales],
  returns: [...seedReturns],
  purchases: [...seedPurchases],
  expenses: [...seedExpenses],
  registers: [...seedRegisters],
  movements: [...seedMovements],
  counts: [...seedCounts],
  notifications: [...seedNotifications],
  auditLogs: [...seedAuditLogs],
  settings: JSON.parse(JSON.stringify(defaultSettings)) as AppSettings
};

let sequence = 1000;

export function nextId(prefix: string): string {
  sequence += 1;
  return `${prefix}-${sequence}`;
}

export function recordAudit(entry: Omit<AuditLogEntry, 'id' | 'createdAt'>): void {
  store.auditLogs = [
  { ...entry, id: nextId('log'), createdAt: new Date().toISOString().slice(0, 19) },
  ...store.auditLogs];

}

export function pushNotification(entry: Omit<AppNotification, 'id' | 'createdAt' | 'read'>): void {
  store.notifications = [
  { ...entry, id: nextId('ntf'), createdAt: new Date().toISOString().slice(0, 19), read: false },
  ...store.notifications];

}