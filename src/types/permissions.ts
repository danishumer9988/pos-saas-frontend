export type RoleName =
'Super Admin' |
'Admin' |
'Manager' |
'Cashier' |
'Inventory Manager' |
'Accountant' |
'Supervisor';

export type ModuleKey =
'dashboard' |
'pos' |
'products' |
'inventory' |
'sales' |
'purchases' |
'customers' |
'suppliers' |
'expenses' |
'register' |
'employees' |
'reports' |
'notifications' |
'audit' |
'settings';

export type ActionKey =
'view' |
'create' |
'edit' |
'delete' |
'export' |
'print' |
'approve' |
'refund';

export const MODULES: {key: ModuleKey;label: string;}[] = [
{ key: 'dashboard', label: 'Dashboard' },
{ key: 'pos', label: 'POS' },
{ key: 'products', label: 'Products' },
{ key: 'inventory', label: 'Inventory' },
{ key: 'sales', label: 'Sales' },
{ key: 'purchases', label: 'Purchases' },
{ key: 'customers', label: 'Customers' },
{ key: 'suppliers', label: 'Suppliers' },
{ key: 'expenses', label: 'Expenses' },
{ key: 'register', label: 'Cash Register' },
{ key: 'employees', label: 'Employees' },
{ key: 'reports', label: 'Reports' },
{ key: 'notifications', label: 'Notifications' },
{ key: 'audit', label: 'Audit Logs' },
{ key: 'settings', label: 'Settings' }];


export const ACTIONS: {key: ActionKey;label: string;}[] = [
{ key: 'view', label: 'View' },
{ key: 'create', label: 'Create' },
{ key: 'edit', label: 'Edit' },
{ key: 'delete', label: 'Delete' },
{ key: 'export', label: 'Export' },
{ key: 'print', label: 'Print' },
{ key: 'approve', label: 'Approve' },
{ key: 'refund', label: 'Refund' }];


export type PermissionMatrix = Partial<Record<ModuleKey, ActionKey[]>>;

const ALL: ActionKey[] = ['view', 'create', 'edit', 'delete', 'export', 'print', 'approve', 'refund'];
const READ: ActionKey[] = ['view', 'export', 'print'];

const everything = (): PermissionMatrix =>
MODULES.reduce<PermissionMatrix>((acc, m) => {
  acc[m.key] = [...ALL];
  return acc;
}, {});

export const ROLE_PERMISSIONS: Record<RoleName, PermissionMatrix> = {
  'Super Admin': everything(),
  Admin: {
    ...everything(),
    settings: ['view', 'create', 'edit', 'export']
  },
  Manager: {
    dashboard: READ,
    pos: ['view', 'create', 'edit', 'print', 'refund'],
    products: ['view', 'create', 'edit', 'export', 'print'],
    inventory: ['view', 'create', 'edit', 'approve', 'export'],
    sales: ['view', 'create', 'export', 'print', 'refund'],
    purchases: ['view', 'create', 'edit', 'approve', 'export', 'print'],
    customers: ['view', 'create', 'edit', 'export'],
    suppliers: ['view', 'create', 'edit', 'export'],
    expenses: ['view', 'create', 'edit', 'approve', 'export'],
    register: ['view', 'create', 'edit', 'approve'],
    employees: ['view', 'export'],
    reports: READ,
    notifications: ['view', 'edit'],
    audit: ['view', 'export']
  },
  Cashier: {
    pos: ['view', 'create', 'edit', 'print'],
    sales: ['view', 'print'],
    customers: ['view', 'create'],
    register: ['view', 'create'],
    notifications: ['view', 'edit']
  },
  'Inventory Manager': {
    dashboard: READ,
    products: ['view', 'create', 'edit', 'export', 'print'],
    inventory: ['view', 'create', 'edit', 'delete', 'approve', 'export', 'print'],
    purchases: ['view', 'create', 'edit', 'export'],
    suppliers: ['view', 'create', 'edit'],
    reports: READ,
    notifications: ['view', 'edit']
  },
  Accountant: {
    dashboard: READ,
    sales: READ,
    purchases: READ,
    customers: READ,
    suppliers: READ,
    expenses: ['view', 'create', 'edit', 'export'],
    register: ['view', 'export'],
    reports: READ,
    notifications: ['view', 'edit'],
    audit: ['view', 'export']
  },
  Supervisor: {
    dashboard: READ,
    pos: ['view', 'create', 'edit', 'print', 'refund'],
    products: ['view', 'edit'],
    inventory: ['view', 'edit', 'approve'],
    sales: ['view', 'print', 'refund'],
    customers: ['view', 'create', 'edit'],
    register: ['view', 'create', 'approve'],
    reports: READ,
    notifications: ['view', 'edit']
  }
};

export const ROLE_NAMES = Object.keys(ROLE_PERMISSIONS) as RoleName[];