import type { SvgIconComponent } from '@mui/icons-material';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import ChairOutlinedIcon from '@mui/icons-material/ChairOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import DeliveryDiningIcon from '@mui/icons-material/DeliveryDining';
import EventSeatIcon from '@mui/icons-material/EventSeat';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import LocalDiningIcon from '@mui/icons-material/LocalDining';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import PercentIcon from '@mui/icons-material/Percent';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import TakeoutDiningIcon from '@mui/icons-material/TakeoutDining';
import WarehouseOutlinedIcon from '@mui/icons-material/WarehouseOutlined';
import type { ActionKey, ModuleKey } from '../../types/permissions';

export type SectionId = 'live-pos' | 'admin';

export interface NavChild {
  label: string;
  to: string;
}

export interface NavItem {
  label: string;
  /** Empty string when comingSoon — no route yet. */
  to: string;
  icon: SvgIconComponent;
  module: ModuleKey;
  action?: ActionKey;
  children?: NavChild[];
  /** Item is listed for visibility but has no live page yet. */
  comingSoon?: boolean;
}

export interface NavSection {
  id: SectionId;
  label: string;
  icon: SvgIconComponent;
  items: NavItem[];
}

/**
 * Two top-level sections only. Every route appears at most once across the
 * whole tree — no duplicated entries, no orphan routes.
 */
export const NAV_SECTIONS: NavSection[] = [
  {
    id: 'live-pos',
    label: 'Live POS',
    icon: PointOfSaleIcon,
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: DashboardOutlinedIcon, module: 'dashboard' },
      { label: 'Take an Order', to: '/pos', icon: PointOfSaleIcon, module: 'pos' },
      {
        label: 'Orders',
        to: '/sales',
        icon: ReceiptLongOutlinedIcon,
        module: 'sales',
        children: [
          { label: 'All orders', to: '/sales' },
          { label: 'Returns', to: '/sales/returns' },
        ],
      },
      { label: 'Kitchen Display', to: '/kitchen', icon: RestaurantIcon, module: 'pos' },
      { label: 'Tables & Floor Plan', to: '/tables', icon: ChairOutlinedIcon, module: 'pos' },
      {
        label: 'Reservation & Waiting List',
        to: '',
        icon: EventSeatIcon,
        module: 'pos',
        comingSoon: true,
      },
      {
        label: 'Dine-In Management',
        to: '',
        icon: LocalDiningIcon,
        module: 'pos',
        comingSoon: true,
      },
      {
        label: 'Takeaway Management',
        to: '',
        icon: TakeoutDiningIcon,
        module: 'pos',
        comingSoon: true,
      },
      {
        label: 'Delivery Management',
        to: '',
        icon: DeliveryDiningIcon,
        module: 'pos',
        comingSoon: true,
      },
      {
        label: 'Inventory & Stock Management',
        to: '/inventory',
        icon: WarehouseOutlinedIcon,
        module: 'inventory',
        children: [
          { label: 'Overview', to: '/inventory' },
          { label: 'Stock movements', to: '/inventory/movements' },
          { label: 'Adjustments', to: '/inventory/adjustments' },
          { label: 'Stock counts', to: '/inventory/counts' },
          { label: 'Barcode labels', to: '/inventory/barcodes' },
        ],
      },
      {
        label: 'Customer Management',
        to: '/customers',
        icon: PeopleAltOutlinedIcon,
        module: 'customers',
      },
      {
        label: 'Staff & Attendance Management',
        to: '/employees',
        icon: BadgeOutlinedIcon,
        module: 'employees',
      },
      {
        label: 'Payment & Financial Transactions',
        to: '/register',
        icon: AccountBalanceWalletOutlinedIcon,
        module: 'register',
        children: [
          { label: 'Current session', to: '/register' },
          { label: 'Open register', to: '/register/open' },
          { label: 'Close register', to: '/register/close' },
          { label: 'Session history', to: '/register/history' },
        ],
      },
      {
        label: 'Tax & Service Charge Management',
        to: '/settings/tax',
        icon: PercentIcon,
        module: 'settings',
      },
      {
        label: 'Reports & Analysis',
        to: '/reports',
        icon: InsightsOutlinedIcon,
        module: 'reports',
        children: [
          { label: 'Reports centre', to: '/reports' },
          { label: 'Sales', to: '/reports/sales' },
          { label: 'Inventory', to: '/reports/inventory' },
          { label: 'Purchases', to: '/reports/purchases' },
          { label: 'Profit', to: '/reports/profit' },
          { label: 'Tax', to: '/reports/tax' },
        ],
      },
      {
        label: 'Notifications',
        to: '/notifications',
        icon: NotificationsOutlinedIcon,
        module: 'notifications',
      },
    ],
  },
  {
    id: 'admin',
    label: 'Admin',
    icon: SettingsOutlinedIcon,
    items: [
      {
        label: 'Products',
        to: '/products',
        icon: Inventory2OutlinedIcon,
        module: 'products',
        children: [
          { label: 'All products', to: '/products' },
          { label: 'New product', to: '/products/new' },
          { label: 'Categories', to: '/categories' },
          { label: 'Deals', to: '/deals' },
        ],
      },
      {
        label: 'Purchases',
        to: '/purchases',
        icon: LocalShippingOutlinedIcon,
        module: 'purchases',
        children: [
          { label: 'All purchases', to: '/purchases' },
          { label: 'New purchase', to: '/purchases/new' },
        ],
      },
      { label: 'Suppliers', to: '/suppliers', icon: StorefrontOutlinedIcon, module: 'suppliers' },
      { label: 'Expenses', to: '/expenses', icon: PaymentsOutlinedIcon, module: 'expenses' },
      {
        label: 'Roles & Permissions',
        to: '/settings/roles',
        icon: AdminPanelSettingsOutlinedIcon,
        module: 'settings',
      },
      {
        label: 'Business Settings',
        to: '/settings/business',
        icon: SettingsOutlinedIcon,
        module: 'settings',
        children: [
          { label: 'Overview', to: '/settings' },
          { label: 'Business', to: '/settings/business' },
          { label: 'POS Counters', to: '/settings/counters' },
          { label: 'POS', to: '/settings/pos' },
          { label: 'Receipt designer', to: '/settings/receipt' },
          { label: 'Payment methods', to: '/settings/payments' },
          { label: 'Printers', to: '/settings/printer' },
          { label: 'Backup & data', to: '/settings/backup' },
        ],
      },
      { label: 'Audit Logs', to: '/audit-logs', icon: HistoryOutlinedIcon, module: 'audit' },
    ],
  },
];

/**
 * True if the item (or one of its children) owns the given pathname.
 * comingSoon items never match — they have no route.
 */
export function itemMatchesPath(item: NavItem, pathname: string): boolean {
  if (item.comingSoon || !item.to) return false;
  if (pathname === item.to) return true;
  if (pathname.startsWith(`${item.to}/`)) return true;
  if (item.children) {
    return item.children.some((c) => pathname === c.to || pathname.startsWith(`${c.to}/`));
  }
  return false;
}

/** Which section owns this path? Used to auto-expand on load and on route change. */
export function sectionForPath(pathname: string): SectionId | null {
  for (const section of NAV_SECTIONS) {
    if (section.items.some((item) => itemMatchesPath(item, pathname))) {
      return section.id;
    }
  }
  return null;
}

/** Labels of items whose children match this path — for auto-expanding submenus. */
export function itemsForPath(pathname: string): string[] {
  return NAV_SECTIONS.flatMap((s) => s.items)
    .filter(
      (item) =>
        !!item.children &&
        item.children.some((c) => pathname === c.to || pathname.startsWith(`${c.to}/`))
    )
    .map((item) => item.label);
}

/** Mobile bottom-nav shortcuts — kept for MobileBottomNav.tsx. */
export const MOBILE_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: DashboardOutlinedIcon, module: 'dashboard' },
  { label: 'Take an Order', to: '/pos', icon: PointOfSaleIcon, module: 'pos' },
  { label: 'Tables & Floor Plan', to: '/tables', icon: ChairOutlinedIcon, module: 'pos' },
  { label: 'Kitchen Display', to: '/kitchen', icon: RestaurantIcon, module: 'pos' },
  { label: 'Orders', to: '/sales', icon: ReceiptLongOutlinedIcon, module: 'sales' },
  { label: 'Products', to: '/products', icon: Inventory2OutlinedIcon, module: 'products' },
];