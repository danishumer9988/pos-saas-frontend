import type { Customer } from '../types/domain';

/** Empty by default. The Walk-in customer is a system row and always exists. */
export const customers: Customer[] = [];

export const WALK_IN_CUSTOMER: Customer = {
  id: 'walk-in',
  code: 'WALK-IN',
  name: 'Walk-in Customer',
  phone: '',
  email: '',
  address: '',
  creditLimit: 0,
  outstanding: 0,
  totalPurchases: 0,
  purchaseCount: 0,
  lastPurchaseAt: null,
  status: 'active',
  createdAt: '2022-01-01T00:00:00',
};