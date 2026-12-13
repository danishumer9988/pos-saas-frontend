import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { computeCart, type CartTotals } from '../utils/cartMath';
import { round2 } from '../utils/currency';
import { salesService } from '../services/salesService';
import { cartKey, toCartItem, type CartItem } from '../types/pos';
import { useNotifications } from './NotificationsContext';
import { useRegister } from './RegisterContext';
import type { Customer, PaymentPart, Product, ProductVariant, Sale, SaleLine } from '../types/domain';

export type OrderType = 'dine_in' | 'take_away' | 'delivery';

export interface OrderItemDB {
  id: string;
  orderNo: string;
  status: string;
  orderType: OrderType;
  tableId?: string;
  tableName?: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  note: string;
  createdAt: string;
  items: any[];
}

export interface CartActionResult { ok: boolean; message?: string; order?: OrderItemDB; }

interface CartContextValue {
  items: CartItem[];
  customer: Customer | null;
  orderDiscount: number;
  note: string;
  orderType: OrderType;
  totals: CartTotals;
  activeOrders: OrderItemDB[];
  editingOrderId: string | null;
  completing: boolean;
  lastSale: Sale | null;
  addProduct: (product: Product, variant?: ProductVariant, quantity?: number) => CartActionResult;
  addDealItem: (item: CartItem) => void;
  setQuantity: (key: string, quantity: number) => CartActionResult;
  changeQuantity: (key: string, delta: number) => CartActionResult;
  setUnitPrice: (key: string, price: number, minimumPrice?: number) => CartActionResult;
  setItemDiscount: (key: string, discount: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  setCustomer: (customer: Customer | null) => void;
  setOrderDiscount: (amount: number) => void;
  setNote: (note: string) => void;
  setOrderType: (type: OrderType) => void;
  activeTable: { id: string; name: string } | null;
  setActiveTable: (table: { id: string; name: string } | null) => void;
  sendToKitchen: (existingOrderId?: string) => Promise<CartActionResult>;
  resumeOrder: (id: string) => void;
  refreshActiveOrders: () => Promise<void>;
  completeSale: (params: { payments: PaymentPart[]; cashierId: string; cashierName: string; }) => Promise<Sale>;
  startNewSale: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
function newKey(): string { return 'pos-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8); }

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { addNotification } = useNotifications();
  const { session: activeRegister } = useRegister();
  const [items, setItems] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orderDiscount, setOrderDiscountState] = useState(0);
  const [note, setNote] = useState('');
  const [orderType, setOrderTypeState] = useState<OrderType>('dine_in');
  const [activeTable, setActiveTable] = useState<{ id: string; name: string } | null>(null);
  const [activeOrders, setActiveOrders] = useState<OrderItemDB[]>([]);
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);
  const [lastSale, setLastSale] = useState<Sale | null>(null);
  const idempotencyKey = useRef(newKey());

  const refreshActiveOrders = useCallback(async () => {
    try {
      const res = await salesService.listOrders();
      setActiveOrders(res.filter((o: any) => !['completed', 'cancelled', 'served'].includes(o.status)));
    } catch (err) { console.error(err); }
  }, []);

  useEffect(() => { void refreshActiveOrders(); }, [refreshActiveOrders]);

  const totals = useMemo(() => computeCart({
    lines: items.map((item) => ({
      unitPrice: item.unitPrice, quantity: item.quantity, discount: item.discount,
      taxRate: item.taxRate, taxInclusive: item.taxInclusive,
    })),
    orderDiscount,
  }), [items, orderDiscount]);

  const addProduct = useCallback((product: Product, variant?: ProductVariant, quantity = 1): CartActionResult => {
    if (product.status !== 'active') return { ok: false, message: product.name + ' is inactive.' };
    const key = cartKey(product, variant);
    setItems((current) => {
      const existing = current.find((item) => item.key === key);
      if (!existing) return [{ ...toCartItem(product, variant), quantity }, ...current];
      return current.map((item) => item.key === key ? { ...item, quantity: item.quantity + quantity } : item);
    });
    return { ok: true };
  }, []);

  const addDealItem = useCallback((dealCartItem: CartItem) => {
    setItems((current) => [dealCartItem, ...current]);
  }, []);

  const setQuantity = useCallback((key: string, quantity: number): CartActionResult => {
    if (!Number.isFinite(quantity) || quantity < 1) return { ok: false, message: 'Quantity must be at least 1.' };
    setItems((current) => current.map((item) => item.key === key ? { ...item, quantity } : item));
    return { ok: true };
  }, []);

  const changeQuantity = useCallback((key: string, delta: number): CartActionResult => {
    const item = items.find((i) => i.key === key);
    if (!item) return { ok: false };
    return setQuantity(key, item.quantity + delta);
  }, [items, setQuantity]);

  const setUnitPrice = useCallback((key: string, price: number, minimumPrice?: number): CartActionResult => {
    if (!Number.isFinite(price) || price <= 0) return { ok: false, message: 'Price must be > 0.' };
    if (minimumPrice !== undefined && price < minimumPrice) return { ok: false, message: 'Price cannot go below ' + minimumPrice + '.' };
    setItems((current) => current.map((item) => item.key === key ? { ...item, unitPrice: round2(price) } : item));
    return { ok: true };
  }, []);

  const setItemDiscount = useCallback((key: string, discount: number) => {
    setItems((current) => current.map((item) => {
      if (item.key !== key) return item;
      const max = round2(item.unitPrice * item.quantity);
      return { ...item, discount: round2(Math.min(Math.max(discount, 0), max)) };
    }));
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((current) => current.filter((item) => item.key !== key));
  }, []);

  const resetCart = useCallback(() => {
    setItems([]); setCustomer(null); setOrderDiscountState(0); setNote(''); setOrderTypeState('dine_in'); setActiveTable(null); setEditingOrderId(null);
    idempotencyKey.current = newKey();
  }, []);

  const clearCart = useCallback(() => {
    setItems([]); setOrderDiscountState(0); setNote(''); setOrderTypeState('dine_in'); setActiveTable(null); setEditingOrderId(null);
  }, []);

  const setOrderDiscount = useCallback((amount: number) => {
    setOrderDiscountState(Number.isFinite(amount) && amount > 0 ? round2(amount) : 0);
  }, []);

  const setOrderType = useCallback((type: OrderType) => setOrderTypeState(type), []);

  const sendToKitchen = useCallback(async (existingOrderId?: string): Promise<CartActionResult> => {
    if (!items.length) return { ok: false, message: 'Nothing to send.' };
    const payload = {
      items: items.map((item) => ({
        productId: item.dealId ? null : item.productId,
        dealId: item.dealId || null,
        name: item.name,
        sku: item.sku,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        discount: item.discount,
        taxRate: item.taxRate,
        taxAmount: 0,
        total: item.unitPrice * item.quantity,
        modifiers: [],
        note: '',
      })),
      discount: orderDiscount,
      note,
      customerId: customer?.id === 'walk-in' ? null : customer?.id ?? null,
      customerName: customer?.name ?? 'Walk-in Customer',
      customerPhone: customer?.phone ?? '',
      orderType,
      tableId: activeTable?.id,
      tableName: activeTable?.name,
      subtotal: totals.subtotal,
      tax: totals.tax,
      total: totals.total,
      status: 'new',
      counterId: activeRegister?.counterId || undefined,
    };
    try {
      let res;
      if (existingOrderId) res = await salesService.updateOrder(existingOrderId, payload);
      else res = await salesService.createOrder(payload);
      await refreshActiveOrders();
      resetCart();
      return { ok: true, message: existingOrderId ? 'Order updated.' : 'Order sent to kitchen.', order: res };
    } catch (err: any) {
      return { ok: false, message: err?.response?.data?.detail || err.message || 'Failed to send to kitchen.' };
    }
  }, [items, orderDiscount, note, customer, orderType, activeTable, totals, refreshActiveOrders, resetCart, activeRegister?.counterId]);

  const resumeOrder = useCallback((id: string) => {
    const order = activeOrders.find((o) => o.id === id);
    if (!order) return;
    const cartItems: CartItem[] = order.items.filter((i: any) => !i.isComponent && !i.isRemoved).map((dbItem: any) => ({
      key: newKey(),
      productId: dbItem.productId,
      name: dbItem.name,
      sku: dbItem.sku,
      unitPrice: dbItem.unitPrice,
      originalPrice: dbItem.unitPrice,
      quantity: dbItem.quantity,
      discount: dbItem.discount,
      taxRate: Number(dbItem.taxRate),
      taxInclusive: false,
      unit: 'Piece',
      imageUrl: '',
      availableStock: 0,
      dealId: dbItem.dealId || undefined,
      dealName: dbItem.dealId ? dbItem.name.replace('[DEAL] ', '') : undefined,
      dealComponents: dbItem.dealId ? (dbItem.dealComponents ?? []).map((component: any) => ({
        productId: component.productId, productName: component.name, quantity: component.quantity,
        variantSku: component.sku, variantLabel: component.variantLabel || '',
      })) : undefined,
    }));
    setItems(cartItems);
    setOrderDiscountState(order.discount);
    setNote(order.note);
    setCustomer(order.customerId ? ({ id: order.customerId, name: order.customerName, phone: order.customerPhone } as Customer) : null);
    setOrderTypeState(order.orderType);
    setActiveTable(order.tableId ? { id: order.tableId, name: order.tableName || 'Table' } : null);
    setEditingOrderId(order.id);
    idempotencyKey.current = newKey();
  }, [activeOrders]);

  const completeSale = useCallback(async (params: { payments: PaymentPart[]; cashierId: string; cashierName: string; }) => {
    if (completing) throw new Error('Order is already being completed.');
    if (!params.cashierId) throw new Error('Authenticated cashier required.');
    setCompleting(true);
    try {
      const lines: SaleLine[] = items.map((item) => {
        const gross = round2(item.unitPrice * item.quantity);
        const net = round2(gross - item.discount);
        const taxAmount = item.taxInclusive ? round2(net - net / (1 + item.taxRate / 100)) : round2(net * item.taxRate / 100);
        return {
          productId: item.dealId ? null : item.productId, dealId: item.dealId ?? null, name: item.name, sku: item.sku,
          unitPrice: item.unitPrice, quantity: item.quantity, discount: item.discount,
          taxRate: item.taxRate, taxAmount, total: item.taxInclusive ? net : round2(net + taxAmount),
        };
      });
      const sale = await salesService.createSale({
        idempotencyKey: idempotencyKey.current,
          customerId: customer?.id === 'walk-in' ? null : customer?.id ?? null,
        customerName: customer?.name ?? 'Walk-in Customer',
        customerPhone: customer?.phone ?? '',
        cashierId: params.cashierId,
        cashierName: params.cashierName,
        lines,
        subtotal: totals.subtotal,
        // The API calculates line discounts from each line. Send only the separate
        // order-level discount here to avoid applying item discounts twice.
        discount: orderDiscount,
        tax: totals.tax,
        total: totals.total,
        payments: params.payments,
        note,
        orderType,
        orderId: editingOrderId ?? null,
        counterId: activeRegister?.counterId || undefined,
      });
      if (editingOrderId) {
        await salesService.updateOrder(editingOrderId, { status: 'completed' });
        await refreshActiveOrders();
      }
      addNotification('sale', 'Sale Completed: ' + sale.invoiceNo, 'Amount: Rs. ' + (sale.total / 100).toLocaleString() + ' - Customer: ' + sale.customerName);
      setLastSale(sale);
      return sale;
    } finally { setCompleting(false); }
  }, [completing, items, customer, totals, orderDiscount, note, orderType, addNotification, editingOrderId, refreshActiveOrders, activeRegister?.counterId]);

  const startNewSale = useCallback(() => { resetCart(); setLastSale(null); }, [resetCart]);

  const value = useMemo<CartContextValue>(() => ({
    items, customer, orderDiscount, note, orderType, activeTable, totals, activeOrders, editingOrderId, completing, lastSale,
    addProduct, addDealItem, setQuantity, changeQuantity, setUnitPrice, setItemDiscount, removeItem,
    clearCart, setCustomer, setOrderDiscount, setNote, setOrderType, setActiveTable,
    sendToKitchen, resumeOrder, refreshActiveOrders, completeSale, startNewSale,
  }), [items, customer, orderDiscount, note, orderType, activeTable, totals, activeOrders, editingOrderId, completing, lastSale,
      addProduct, addDealItem, setQuantity, changeQuantity, setUnitPrice, setItemDiscount, removeItem,
      clearCart, setOrderDiscount, setOrderType, sendToKitchen, resumeOrder, refreshActiveOrders, completeSale, startNewSale]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider');
  return context;
}