import type { AppSettings } from '../types/domain';

/**
 * The shape of a brand-new workspace. All user-facing fields start blank —
 * nothing demo goes in here. The real values come from GET /settings/.
 */
export const defaultSettings: AppSettings = {
  business: {
    name: '',
    logoText: '',
    address: '',
    phone: '',
    email: '',
    website: '',
  },
  locale: {
    currency: 'PKR',
    currencySymbol: 'Rs.',
    timezone: 'Asia/Karachi',
    clock: '12h',
  },
  pos: {
    defaultCustomerId: null,
    defaultTaxRate: 0,
    taxInclusive: false,
    gridSize: 'comfortable',
    invoicePrefix: 'INV-',
    nextInvoiceNumber: 1,
    autoPrintReceipt: false,
    allowPriceOverride: true,
    shortcuts: {
      help: 'F1',
      searchProduct: 'F2',
      searchCustomer: 'F3',
      customerPanel: 'F4',
      holdSale: 'F6',
      discount: 'F7',
      payment: 'F8',
      quantity: 'F9',
      complete: 'F10',
      fullscreen: 'F11',
      cancel: 'Escape',
      globalSearch: 'Ctrl+K',
      newSale: 'Ctrl+N',
      print: 'Ctrl+P',
    },
  },
  receipt: {
    paperSize: '80mm',
    showLogo: false,
    header: '',
    footer: '',
    terms: '',
    showTaxInfo: false,
    showCustomer: false,
  },
  tax: {
    rates: [],
    inclusiveByDefault: false,
  },
  payments: {
    cash: true,
    card: true,
    bank: true,
    jazzcash: false,
    easypaisa: false,
    credit: false,
    other: false,
  },
  notifications: {
    email: false,
    system: true,
    lowStockThreshold: 0,
  },
  printer: {
    receiptPrinter: '',
    reportPrinter: '',
    barcodePrinter: '',
    copies: 1,
    autoPrint: false,
  },
};