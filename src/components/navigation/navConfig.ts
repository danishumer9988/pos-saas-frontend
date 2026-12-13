import type { SvgIconComponent } from '@mui/icons-material';
import ChairOutlinedIcon from '@mui/icons-material/ChairOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import WarehouseOutlinedIcon from '@mui/icons-material/WarehouseOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import type { ActionKey, ModuleKey } from '../../types/permissions';

export interface NavItem {
  label: string;
  to: string;
  icon: SvgIconComponent;
  module: ModuleKey;
  action?: ActionKey;
  children?: {label: string;to: string;}[];
}

export const NAV_SECTIONS: {heading: string;items: NavItem[];}[] = [
  {
    heading: 'Live POS',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: DashboardOutlinedIcon, module: 'dashboard' },
      { label: 'Take an order', to: '/pos', icon: PointOfSaleIcon, module: 'pos' },
      { label: 'Floor Plan', to: '/tables', icon: ChairOutlinedIcon, module: 'pos' },
      { label: 'Kitchen Display', to: '/kitchen', icon: RestaurantIcon, module: 'pos' },
      { 
        label: 'Sales', 
        to: '/sales', 
        icon: ReceiptLongOutlinedIcon, 
        module: 'sales',
        children: [
          { label: 'All sales', to: '/sales' }, 
          { label: 'Returns', to: '/sales/returns' }
        ]
      },
      { 
        label: 'Cash Register', 
        to: '/register', 
        icon: AccountBalanceWalletOutlinedIcon, 
        module: 'register',
        children: [
          { label: 'Current session', to: '/register' },
          { label: 'Open register', to: '/register/open' },
          { label: 'Close register', to: '/register/close' },
          { label: 'Session history', to: '/register/history' }
        ]
      },
      { label: 'Categories', to: '/categories', icon: LocalOfferOutlinedIcon, module: 'products' },
      { label: 'Deals', to: '/deals', icon: LocalOfferOutlinedIcon, module: 'products' },
      { label: 'Products', to: '/products', icon: Inventory2OutlinedIcon, module: 'products' },
      { 
        label: 'Inventory', 
        to: '/inventory', 
        icon: WarehouseOutlinedIcon, 
        module: 'inventory',
        children: [
          { label: 'Overview', to: '/inventory' },
          { label: 'Stock movements', to: '/inventory/movements' },
          { label: 'Adjustments', to: '/inventory/adjustments' },
          { label: 'Stock counts', to: '/inventory/counts' },
          { label: 'Barcode labels', to: '/inventory/barcodes' }
        ]
      },
      { 
        label: 'Purchases', 
        to: '/purchases', 
        icon: LocalShippingOutlinedIcon, 
        module: 'purchases',
        children: [
          { label: 'All purchases', to: '/purchases' }, 
          { label: 'New purchase', to: '/purchases/new' }
        ]
      },
      { label: 'Customers', to: '/customers', icon: PeopleAltOutlinedIcon, module: 'customers' },
      { label: 'Suppliers', to: '/suppliers', icon: StorefrontOutlinedIcon, module: 'suppliers' },
      { label: 'Expenses', to: '/expenses', icon: PaymentsOutlinedIcon, module: 'expenses' },
      { 
        label: 'Settings', 
        to: '/settings', 
        icon: SettingsOutlinedIcon, 
        module: 'settings',
        children: [
          { label: 'Overview', to: '/settings' },
          { label: 'Business', to: '/settings/business' },
          { label: 'POS Counters', to: '/settings/counters' },
          { label: 'POS', to: '/settings/pos' },
          { label: 'Receipt designer', to: '/settings/receipt' },
          { label: 'Tax', to: '/settings/tax' },
          { label: 'Payment methods', to: '/settings/payments' },
          { label: 'Users & roles', to: '/settings/roles' },
          { label: 'Employees', to: '/employees' },
          { label: 'Printers', to: '/settings/printer' },
          { label: 'Backup & data', to: '/settings/backup' }
        ]
      }
    ]
  },
  {
    heading: 'Insight & system',
    items: [
      { 
        label: 'Reports', 
        to: '/reports', 
        icon: InsightsOutlinedIcon, 
        module: 'reports',
        children: [
          { label: 'Reports centre', to: '/reports' },
          { label: 'Sales', to: '/reports/sales' },
          { label: 'Inventory', to: '/reports/inventory' },
          { label: 'Purchases', to: '/reports/purchases' },
          { label: 'Profit', to: '/reports/profit' },
          { label: 'Tax', to: '/reports/tax' }
        ]
      },
      { label: 'Notifications', to: '/notifications', icon: NotificationsOutlinedIcon, module: 'notifications' },
      { label: 'Audit Logs', to: '/audit-logs', icon: HistoryOutlinedIcon, module: 'audit' }
    ]
  }
];

export const MOBILE_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: DashboardOutlinedIcon, module: 'dashboard' },
  { label: 'Take an order', to: '/pos', icon: PointOfSaleIcon, module: 'pos' },
      { label: 'Floor Plan', to: '/tables', icon: ChairOutlinedIcon, module: 'pos' },
      { label: 'Kitchen Display', to: '/kitchen', icon: RestaurantIcon, module: 'pos' },
  { label: 'Sales', to: '/sales', icon: ReceiptLongOutlinedIcon, module: 'sales' },
  { label: 'Categories', to: '/categories', icon: LocalOfferOutlinedIcon, module: 'products' },
      { label: 'Deals', to: '/deals', icon: LocalOfferOutlinedIcon, module: 'products' },
      { label: 'Products', to: '/products', icon: Inventory2OutlinedIcon, module: 'products' },
];