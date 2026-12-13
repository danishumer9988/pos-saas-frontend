export type ID = string;

export type Status = 'active' | 'inactive';

export interface Category {
  id: ID;
  name: string;
  productCount: number;
  unit_options?: string[];
  display_order?: number;
  color?: string;
}

export interface Brand {
  id: ID;
  name: string;
}

export type VariantAttributeName = 'Size' | 'Volume' | 'Weight' | 'Pack' | 'Colour' | 'Grade';

export interface ProductVariant {
  id: ID;
  label: string;
  sku: string;
  barcode: string;
  attributes: Partial<Record<VariantAttributeName, string>>;
  price: number;
  stock: number;
}

export interface Product {
  id: ID;
  name: string;
  sku: string;
  barcode: string;
  code: string;
  description: string;
  categoryId: ID;
  categoryName: string;
  brandId: ID;
  brandName: string;
  supplierId: ID;
  supplierSku: string;
  unit: string;
  costPrice: number;
  salePrice: number;
  wholesalePrice: number;
  minimumSalePrice: number;
  taxCategory: string;
  taxRate: number;
  taxInclusive: boolean;
  stock: number;
  reserved: number;
  minimumStock: number;
  maximumStock: number;
  reorderLevel: number;
  discountPercent: number;
  imageUrl: string;
  gallery: string[];
  status: Status;
  isOngoing: boolean;
  hasVariants: boolean;
  variants: ProductVariant[];
  expiryDate?: string;
  createdAt: string;
  display_order?: number;
  color?: string;
}

export interface Customer {
  id: ID;
  code: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  creditLimit: number;
  outstanding: number;
  totalPurchases: number;
  purchaseCount: number;
  lastPurchaseAt: string | null;
  status: Status;
  createdAt: string;
}

export interface Supplier {
  id: ID;
  name: string;
  company: string;
  phone: string;
  email: string;
  address: string;
  taxNumber: string;
  openingBalance: number;
  outstanding: number;
  totalPurchases: number;
  status: Status;
}

export type PaymentMethod =
  | 'cash'
  | 'card'
  | 'bank'
  | 'jazzcash'
  | 'easypaisa'
  | 'credit'
  | 'other';

export interface PaymentPart {
  method: PaymentMethod;
  amount: number;
  reference?: string;
  received?: number;
  change?: number;
}

export type SaleStatus = 'paid' | 'pending' | 'partial' | 'cancelled' | 'refunded' | 'draft';

export interface SaleLine {
  productId: ID | null;
  dealId?: ID | null;
  variantId?: ID;
  name: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  discount: number;
  taxRate: number;
  taxAmount: number;
  total: number;
}

export interface Sale {
  id: ID;
  invoiceNo: string;
  customerId: ID | null;
  customerName: string;
  customerPhone?: string;
  orderType?: string;
  cashierId: ID;
  cashierName: string;
  lines: SaleLine[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid: number;
  due: number;
  change: number;
  payments: PaymentPart[];
  status: SaleStatus;
  note?: string;
  createdAt: string;
}

export type ReturnReason = 'damaged' | 'wrong_item' | 'changed_mind' | 'defective' | 'other';

export type RefundMethod = 'cash' | 'card' | 'store_credit';

export interface ReturnLine {
  productId: ID | null;
  name: string;
  sku: string;
  purchasedQty: number;
  returnQty: number;
  unitPrice: number;
  refund: number;
  reason: ReturnReason;
}

export interface SaleReturn {
  id: ID;
  returnNo: string;
  saleId: ID;
  invoiceNo: string;
  customerName: string;
  customerPhone?: string;
  orderType?: string;
  lines: ReturnLine[];
  refundTotal: number;
  refundMethod: RefundMethod;
  processedBy: string;
  createdAt: string;
  status: 'completed' | 'pending';
}

export type PurchaseStatus = 'received' | 'partial' | 'ordered' | 'cancelled';

export interface PurchaseLine {
  productId: ID;
  name: string;
  sku: string;
  quantity: number;
  cost: number;
  discount: number;
  taxRate: number;
  total: number;
}

export interface Purchase {
  id: ID;
  purchaseNo: string;
  supplierId: ID;
  supplierName: string;
  supplierInvoiceNo: string;
  lines: PurchaseLine[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paid: number;
  due: number;
  paymentMethod: PaymentMethod;
  status: PurchaseStatus;
  createdAt: string;
}

export type ExpenseCategory =
  | 'rent'
  | 'electricity'
  | 'internet'
  | 'salaries'
  | 'transport'
  | 'maintenance'
  | 'marketing'
  | 'supplies'
  | 'other';

export interface Expense {
  id: ID;
  reference: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  paymentMethod: PaymentMethod;
  description: string;
  attachmentName?: string;
  employeeId: ID;
  employeeName: string;
}

export type StockMovementType =
  | 'sale'
  | 'purchase'
  | 'return'
  | 'adjustment'
  | 'opening';

export type AdjustmentReason = 'damaged' | 'lost' | 'expired' | 'correction' | 'opening' | 'other';

export interface StockMovement {
  id: ID;
  productId: ID;
  productName: string;
  sku: string;
  type: StockMovementType;
  quantity: number;
  balanceAfter: number;
  reference: string;
  reason?: AdjustmentReason;
  note?: string;
  userName: string;
  createdAt: string;
}

export interface StockCount {
  id: ID;
  reference: string;
  itemsCounted: number;
  variances: number;
  status: 'completed' | 'in_progress';
  createdAt: string;
  countedBy: string;
}

export interface RegisterSession {
  id: ID;
  registerName: string;
  cashierId: ID;
  cashierName: string;
  openingCash: number;
  cashSales: number;
  cardSales: number;
  cashRefunds: number;
  expenses: number;
  cashIn: number;
  cashOut: number;
  counterId?: ID | null;
  counterName?: string | null;
  countedCash: number | null;
  openedAt: string;
  closedAt: string | null;
  note?: string;
  status: 'open' | 'closed';
}

export type NotificationType =
  | 'low_stock'
  | 'out_of_stock'
  | 'sale'
  | 'return'
  | 'purchase'
  | 'payment'
  | 'register'
  | 'system';

export interface AppNotification {
  id: ID;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface AuditLogEntry {
  id: ID;
  userName: string;
  role: string;
  action: string;
  module: string;
  record: string;
  ip: string;
  createdAt: string;
}

export interface TaxRate {
  id: ID;
  name: string;
  rate: number;
  category: string;
}

export interface AppSettings {
  business: {
    name: string;
    logoText: string;
    address: string;
    phone: string;
    email: string;
    website: string;
  };
  locale: {
    currency: string;
    currencySymbol: string;
    timezone: string;
    clock: '12h' | '24h';
  };
  pos: {
    defaultCustomerId: ID | null;
    defaultTaxRate: number;
    taxInclusive: boolean;
    gridSize: 'compact' | 'comfortable' | 'large';
    invoicePrefix: string;
    nextInvoiceNumber: number;
    autoPrintReceipt: boolean;
    allowPriceOverride: boolean;
    shortcuts: Record<string, string>;
  };
  receipt: {
    paperSize: '58mm' | '80mm' | 'A4';
    showLogo: boolean;
    header: string;
    footer: string;
    terms: string;
    showTaxInfo: boolean;
    showCustomer: boolean;
  };
  tax: {
    rates: TaxRate[];
    inclusiveByDefault: boolean;
  };
  payments: Record<PaymentMethod, boolean>;
  notifications: {
    email: boolean;
    system: boolean;
    lowStockThreshold: number;
  };
  printer: {
    receiptPrinter: string;
    reportPrinter: string;
    barcodePrinter: string;
    copies: number;
    autoPrint: boolean;
  };
}