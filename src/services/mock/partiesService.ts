import { request } from './transport';
import type { Customer, Supplier } from '../../types/domain';
import type { PartyFilters } from '../real/partiesService';

export const partiesService = {
  listCustomers(_filters?: PartyFilters): Promise<Customer[]> {
    return request({ path: '/customers', resolve: () => [] });
  },
  getCustomer(_id: string): Promise<Customer> {
    return request({ path: `/customers/${_id}`, resolve: () => ({} as Customer) });
  },
  createCustomer(_payload: any): Promise<Customer> {
    return request({ method: 'POST', path: '/customers', resolve: () => ({} as Customer) });
  },
  updateCustomer(_id: string, _payload: any): Promise<Customer> {
    return request({ method: 'PATCH', path: `/customers/${_id}`, resolve: () => ({} as Customer) });
  },
  deleteCustomer(_id: string): Promise<void> {
    return request({ method: 'DELETE', path: `/customers/${_id}`, resolve: () => undefined });
  },
  listSuppliers(_filters?: PartyFilters): Promise<Supplier[]> {
    return request({ path: '/suppliers', resolve: () => [] });
  },
  getSupplier(_id: string): Promise<Supplier> {
    return request({ path: `/suppliers/${_id}`, resolve: () => ({} as Supplier) });
  },
  createSupplier(_payload: any): Promise<Supplier> {
    return request({ method: 'POST', path: '/suppliers', resolve: () => ({} as Supplier) });
  }
};