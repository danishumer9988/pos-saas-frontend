import type { ID, Status } from '../types/domain';
import type { RoleName } from '../types/permissions';

export interface Employee {
  id: ID;
  name: string;
  username: string;
  email: string;
  phone: string;
  role: RoleName;
  status: Status;
  lastActiveAt: string | null;
  joinedAt: string;
}

export const employees: Employee[] = [
{
  id: 'usr-1',
  name: 'Bilal Ahmed',
  username: 'bilal.admin',
  email: 'bilal@greenvalleyagri.pk',
  phone: '+92 300 4412887',
  role: 'Super Admin',
  status: 'active',
  lastActiveAt: '2026-08-25T09:12:00',
  joinedAt: '2022-03-14T09:00:00'
},
{
  id: 'usr-2',
  name: 'Sana Riaz',
  username: 'sana.manager',
  email: 'sana@greenvalleyagri.pk',
  phone: '+92 301 7788221',
  role: 'Manager',
  status: 'active',
  lastActiveAt: '2026-08-25T08:44:00',
  joinedAt: '2022-09-01T09:00:00'
},
{
  id: 'usr-3',
  name: 'Hamza Tariq',
  username: 'hamza.cashier',
  email: 'hamza@greenvalleyagri.pk',
  phone: '+92 333 5512090',
  role: 'Cashier',
  status: 'active',
  lastActiveAt: '2026-08-25T09:30:00',
  joinedAt: '2023-06-19T09:00:00'
},
{
  id: 'usr-4',
  name: 'Nadia Aslam',
  username: 'nadia.inventory',
  email: 'nadia@greenvalleyagri.pk',
  phone: '+92 321 9087445',
  role: 'Inventory Manager',
  status: 'active',
  lastActiveAt: '2026-08-24T17:05:00',
  joinedAt: '2023-01-09T09:00:00'
},
{
  id: 'usr-5',
  name: 'Faisal Mehmood',
  username: 'faisal.accounts',
  email: 'faisal@greenvalleyagri.pk',
  phone: '+92 345 1120066',
  role: 'Accountant',
  status: 'active',
  lastActiveAt: '2026-08-24T16:20:00',
  joinedAt: '2021-11-02T09:00:00'
},
{
  id: 'usr-6',
  name: 'Zubair Hussain',
  username: 'zubair.super',
  email: 'zubair@greenvalleyagri.pk',
  phone: '+92 302 4456123',
  role: 'Supervisor',
  status: 'active',
  lastActiveAt: '2026-08-25T08:02:00',
  joinedAt: '2024-02-12T09:00:00'
},
{
  id: 'usr-7',
  name: 'Ayesha Khalid',
  username: 'ayesha.cashier',
  email: 'ayesha@greenvalleyagri.pk',
  phone: '+92 308 6634001',
  role: 'Cashier',
  status: 'inactive',
  lastActiveAt: '2026-07-30T15:40:00',
  joinedAt: '2024-08-05T09:00:00'
}];