import { http } from './http';
import type { Customer, Supplier } from '../../types/domain';

export interface PartyFilters {
  search?: string;
  status?: 'all' | 'active' | 'inactive';
  hasOutstanding?: boolean;
}

export const partiesService = {
  async listCustomers(filters: PartyFilters = {}): Promise<Customer[]> {
    const res = await http.get<any>('/customers', { query: filters });
    return Array.isArray(res) ? res : res.rows || [];
  },
  async getCustomer(id: string): Promise<Customer> {
    return http.get<Customer>(`/customers/${id}`);
  },
  async createCustomer(payload: { name: string; phone: string; email: string; address: string; creditLimit: number }): Promise<Customer> {
    return http.post<Customer>('/customers', {
      name: payload.name,
      phone: payload.phone,
      email: payload.email,
      address: payload.address,
      credit_limit: payload.creditLimit,
    });
  },
  async updateCustomer(id: string, payload: any): Promise<Customer> {
    return http.patch<Customer>(`/customers/${id}`, payload);
  },
  async deleteCustomer(id: string): Promise<void> {
    return http.delete<void>(`/customers/${id}`);
  },
  async listSuppliers(filters: PartyFilters = {}): Promise<Supplier[]> {
    const res = await http.get<any>('/suppliers', { query: filters });
    return Array.isArray(res) ? res : res.rows || [];
  },
  async getSupplier(id: string): Promise<Supplier> {
    return http.get<Supplier>(`/suppliers/${id}`);
  },
  async createSupplier(payload: any): Promise<Supplier> {
    return http.post<Supplier>('/suppliers', payload);
  }
};