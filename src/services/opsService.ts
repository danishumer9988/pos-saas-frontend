import { http } from './real/http';
import type { Employee } from '../data/employees';

const rows = <T,>(value: any): T[] => Array.isArray(value) ? value : value?.rows ?? [];
export const opsService = {
  async listEmployees(filters: any = {}): Promise<Employee[]> { return rows<Employee>(await http.get<any>('/auth/users', { query: filters })); },
  getEmployee(id: string): Promise<Employee> { return http.get<Employee>(`/auth/users/${id}`); },
  createEmployee(payload: any): Promise<Employee> { return http.post<Employee>('/auth/users', payload); },
  updateEmployee(id: string, payload: any): Promise<Employee> { return http.patch<Employee>(`/auth/users/${id}`, payload); },
  async listPurchases(filters: any = {}): Promise<any[]> { return rows<any>(await http.get<any>('/purchases', { query: filters })); },
  getPurchase(id: string): Promise<any> { return http.get<any>(`/purchases/${id}`); },
  createPurchase(payload: any): Promise<any> { return http.post<any>('/purchases', payload); },
  async listExpenses(filters: any = {}): Promise<any[]> { return rows<any>(await http.get<any>('/expenses', { query: filters })); },
  createExpense(payload: any): Promise<any> { return http.post<any>('/expenses', payload); },
  async listRegisters(): Promise<any[]> { return rows<any>(await http.get<any>('/registers')); },
  getOpenRegister(): Promise<any> { return http.get<any>('/registers/current'); },
  openRegister(payload: any): Promise<any> { return http.post<any>('/registers', payload); },
  closeRegister(id: string, payload: any): Promise<any> { return http.post<any>(`/registers/${id}/close`, payload); },
  listRegisterCashMovements(id: string): Promise<any[]> { return http.get<any[]>(`/registers/${id}/cash-movements`); },
  createRegisterCashMovement(id: string, payload: { direction: 'in' | 'out'; amount: number; reason: string; note?: string }): Promise<any> { return http.post<any>(`/registers/${id}/cash-movements`, payload); },
  handoverRegister(id: string, payload: { cashierId: string; note?: string }): Promise<any> { return http.post<any>(`/registers/${id}/handover`, payload); },
  listRegisterHandovers(id: string): Promise<any[]> { return http.get<any[]>(`/registers/${id}/handovers`); },
};
