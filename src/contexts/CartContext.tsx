import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Customer, PaymentPart, Product, ProductVariant } from '../types/domain';
import type { CartItem } from '../types/pos';
import { http } from '../services/real/http';
import { salesService } from '../services/salesService';

export interface MinimalCustomer {
  id: string;
  name: string;
  phone: string;
}

export interface CartTotals {
  quantity: number;
  itemCount: number;
  subtotal: number;
  lineDiscount: number;
  orderDiscount: number;
  discount: number;
  tax: number;
  total: number;
}

type CartItemExt = CartItem & {
  backendId?: string;
  sourceOrderId?: string;
  sendToKitchen?: boolean;
  note?: string;
  dealName?: string;
  dealComponents?: Array<{
    productId: string;
    productName: string;
    quantity: number;
    variantSku?: string;
    variantLabel?: string;
  }>;
};

export type OrderItemDB = any;

type OrderType = 'dine_in' | 'take_away' | 'delivery';

interface SendResult {
  ok: boolean;
  message?: string;
  order?: any;
}

interface CartContextValue {
  items: CartItemExt[];
  totals: CartTotals;
  customer: Customer | null;
  note: string;
  orderType: OrderType;
  activeTable: { id: string; name: string } | null;
  orderDiscount: number;
  editingOrderId: string | null;
  editingOrderIds: string[];
  completing: boolean;
  lastSale: any;
  activeOrders: any[];

  addProduct: (product: Product, variant?: ProductVariant) => { ok: boolean; message?: string };
  addDealItem: (item: CartItemExt) => void;
  setQuantity: (key: string, quantity: number) => { ok: boolean; message?: string };
  changeQuantity: (key: string, delta: number) => { ok: boolean; message?: string };
  setUnitPrice: (key: string, price: number) => { ok: boolean; message?: string };
  setItemDiscount: (key: string, discount: number) => void;
  setItemSendToKitchen: (key: string, value: boolean) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  setCustomer: (customer: Customer | MinimalCustomer | null) => void;
  setNote: (note: string) => void;
  setOrderType: (type: OrderType) => void;
  setActiveTable: (table: { id: string; name: string } | null) => void;
  setOrderDiscount: (amount: number) => void;
  sendToKitchen: (orderId?: string) => Promise<SendResult>;
  completeSale: (payload: {
    payments: PaymentPart[];
    cashierId: string;
    cashierName: string;
  }) => Promise<void>;
  resumeOrder: (id: string) => Promise<void>;
  resumeOrders: (ids: string[]) => Promise<void>;
  startNewSale: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function calcLineTax(item: CartItemExt): number {
  const net = Math.max(
    0,
    Number(item.unitPrice || 0) * Number(item.quantity || 0) - Number(item.discount || 0)
  );
  if (!item.taxRate) return 0;
  return Math.round((net * Number(item.taxRate)) / 100);
}

function toUiOrderType(value: any): OrderType {
  const s = String(value || '').toLowerCase();
  if (s === 'delivery') return 'delivery';
  if (s === 'take_away' || s === 'takeaway') return 'take_away';
  return 'dine_in';
}

function toBackendOrderType(type: OrderType): 'dine_in' | 'takeaway' | 'delivery' {
  return type === 'take_away' ? 'takeaway' : type;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItemExt[]>([]);
  const [customerState, setCustomerState] = useState<Customer | null>(null);
  const [note, setNote] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('dine_in');
  const [activeTable, setActiveTable] = useState<{ id: string; name: string } | null>(null);
  const [orderDiscount, setOrderDiscount] = useState(0);
  const [editingOrderIds, setEditingOrderIds] = useState<string[]>([]);
  const [completing, setCompleting] = useState(false);
  const [lastSale, setLastSale] = useState<any>(null);
  const [activeOrders] = useState<any[]>([]);

  const editingOrderId = editingOrderIds[0] ?? null;

  const resetMeta = useCallback(() => {
    setCustomerState(null);
    setActiveTable(null);
    setNote('');
    setOrderDiscount(0);
    setEditingOrderIds([]);
    setOrderType('dine_in');
  }, []);

  const setCustomer = useCallback(
    (input: Customer | MinimalCustomer | null) => {
      if (!input) {
        setCustomerState(null);
        return;
      }
      setCustomerState(input as Customer);
    },
    []
  );

  const totals = useMemo<CartTotals>(() => {
    const quantity = items.reduce((s, i) => s + Number(i.quantity || 0), 0);
    const subtotal = items.reduce(
      (s, i) => s + Number(i.unitPrice || 0) * Number(i.quantity || 0),
      0
    );
    const lineDiscount = items.reduce((s, i) => s + Number(i.discount || 0), 0);
    const cappedOrderDiscount = Math.min(
      Math.max(0, orderDiscount),
      Math.max(0, subtotal - lineDiscount)
    );
    const tax = items.reduce((s, i) => s + calcLineTax(i), 0);
    const total = Math.max(0, subtotal - lineDiscount - cappedOrderDiscount + tax);
    return {
      quantity,
      itemCount: quantity,
      subtotal,
      lineDiscount,
      orderDiscount: cappedOrderDiscount,
      discount: lineDiscount + cappedOrderDiscount,
      tax,
      total,
    };
  }, [items, orderDiscount]);

  const addProduct = useCallback((product: Product, variant?: ProductVariant) => {
    const rawPrice = variant
      ? Number(
          (variant as any).price ??
            (product as any).salePrice ??
            (product as any).sale_price ??
            (product as any).price ??
            0
        )
      : Number(
          (product as any).salePrice ??
            (product as any).sale_price ??
            (product as any).price ??
            0
        );
    const taxRate = Number((product as any).taxRate ?? (product as any).tax_rate ?? 0);
    const sku = variant?.sku || product.sku;
    const name =
      variant && (variant as any).label
        ? `${product.name} — ${(variant as any).label}`
        : product.name;
    const stock = variant
      ? Number((variant as any).stock ?? 0)
      : Number((product as any).stock ?? 0);

    if (!(product as any).isOngoing && stock <= 0) {
      return { ok: false, message: `${name} is out of stock.` };
    }

    const station = (product as any).station;
    const defaultKitchen = station ? station === 'kitchen' : true;

    const key = variant
      ? `${product.id}::${variant.id || variant.sku || 'v'}`
      : String(product.id);

    let added = false;
    setItems((prev) => {
      const existing = prev.find(
        (i) =>
          i.key === key ||
          (i.productId === product.id && i.sku === sku && !i.dealId && !i.backendId)
      );
      if (existing) {
        if (!(product as any).isOngoing && stock > 0 && existing.quantity + 1 > stock) {
          return prev;
        }
        added = true;
        return prev.map((i) =>
          i.key === existing.key ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      added = true;
      const newItem: CartItemExt = {
        key,
        productId: product.id,
        name,
        sku,
        unit: (product as any).unit || 'Piece',
        unitPrice: rawPrice,
        originalPrice: rawPrice,
        quantity: 1,
        discount: 0,
        taxRate,
        taxInclusive: false,
        availableStock: stock || 9999,
        imageUrl: (product as any).imageUrl || (product as any).image_url || '',
        sendToKitchen: defaultKitchen,
      };
      return [...prev, newItem];
    });
    return added ? { ok: true } : { ok: false, message: 'Stock limit reached.' };
  }, []);

  const addDealItem = useCallback((item: CartItemExt) => {
    setItems((prev) => {
      const existing = prev.find(
        (i) => i.dealId && i.dealId === item.dealId && i.sku === item.sku && !i.backendId
      );
      if (existing) {
        return prev.map((i) =>
          i.key === existing.key ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      const nextItem: CartItemExt = {
        ...item,
        sendToKitchen: item.sendToKitchen !== false,
      };
      return [...prev, nextItem];
    });
  }, []);

  const setQuantity = useCallback(
    (key: string, quantity: number) => {
      const qty = Math.max(0, Math.floor(Number(quantity) || 0));
      setItems((prev) => {
        const next =
          qty <= 0
            ? prev.filter((i) => i.key !== key)
            : prev.map((i) => (i.key === key ? { ...i, quantity: qty } : i));
        if (next.length === 0) {
          resetMeta();
        }
        return next;
      });
      return { ok: true };
    },
    [resetMeta]
  );

  const changeQuantity = useCallback(
    (key: string, delta: number) => {
      setItems((prev) => {
        const next = prev
          .map((i) => (i.key === key ? { ...i, quantity: i.quantity + delta } : i))
          .filter((i) => i.quantity > 0);
        if (next.length === 0) {
          resetMeta();
        }
        return next;
      });
      return { ok: true };
    },
    [resetMeta]
  );

  const setUnitPrice = useCallback((key: string, price: number) => {
    const val = Math.max(0, Number(price) || 0);
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, unitPrice: val } : i)));
    return { ok: true };
  }, []);

  const setItemDiscount = useCallback((key: string, discount: number) => {
    const val = Math.max(0, Number(discount) || 0);
    setItems((prev) =>
      prev.map((i) => {
        if (i.key !== key) return i;
        const maxDiscount = Number(i.unitPrice || 0) * Number(i.quantity || 0);
        return { ...i, discount: Math.min(val, maxDiscount) };
      })
    );
  }, []);

  const setItemSendToKitchen = useCallback((key: string, value: boolean) => {
    setItems((prev) =>
      prev.map((i) => (i.key === key && !i.backendId ? { ...i, sendToKitchen: value } : i))
    );
  }, []);

  const removeItem = useCallback(
    (key: string) => {
      setItems((prev) => {
        const next = prev.filter((i) => i.key !== key);
        if (next.length === 0) {
          resetMeta();
        }
        return next;
      });
    },
    [resetMeta]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    resetMeta();
  }, [resetMeta]);

  const startNewSale = useCallback(() => {
    setItems([]);
    resetMeta();
    setLastSale(null);
  }, [resetMeta]);

  const resumeOrders = useCallback(async (ids: string[]) => {
    const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
    if (!uniqueIds.length) return;

    const fetched = await Promise.all(uniqueIds.map((oid) => salesService.getOrder(oid)));
    const orders = fetched.filter(Boolean);

    const mapped: CartItemExt[] = [];
    for (const order of orders) {
      const rawItems: any[] = order?.items || [];
      rawItems
        .filter((it) => !it.isRemoved && !it.isComponent)
        .forEach((it, idx) => {
          const isDeal = Boolean(it.dealId);
          const unitPrice = Number(it.unitPrice ?? 0);
          const dealComponents = Array.isArray(it.dealComponents)
            ? it.dealComponents.map((c: any) => ({
                productId: c.productId,
                productName: c.name || c.productName,
                quantity: c.quantity,
                variantSku: c.sku || c.variantSku,
                variantLabel: c.variantLabel || '',
              }))
            : undefined;

          mapped.push({
            key: it.id || `resumed-${order.id}-${idx}`,
            backendId: it.id,
            sourceOrderId: order.id,
            productId: it.productId ?? null,
            name: it.name,
            sku: it.sku || '',
            unit: isDeal ? 'deal' : 'Piece',
            unitPrice,
            originalPrice: unitPrice,
            quantity: Number(it.quantity ?? 1),
            discount: Number(it.discount ?? 0),
            taxRate: Number(it.taxRate ?? 0),
            taxInclusive: false,
            availableStock: 9999,
            imageUrl: '',
            dealId: it.dealId ?? null,
            dealName: isDeal ? it.name : undefined,
            dealComponents,
            note: it.note || '',
            sendToKitchen: it.sendToKitchen !== false,
          });
        });
    }

    const lineDiscountTotal = mapped.reduce((s, i) => s + Number(i.discount || 0), 0);
    const totalOrderDiscounts = orders.reduce((s, o) => s + Number(o?.discount || 0), 0);
    const orderLevelDiscount = Math.max(0, totalOrderDiscounts - lineDiscountTotal);

    const primary = orders[0];

    setItems(mapped);
    setEditingOrderIds(orders.map((o) => o.id));
    setOrderType(toUiOrderType(primary?.orderType));
    setNote(primary?.note || '');
    setOrderDiscount(orderLevelDiscount);

    if (primary?.tableId || primary?.tableName) {
      setActiveTable({
        id: primary.tableId || primary.table_id || '',
        name: primary.tableName || primary.table_name || '',
      });
    } else {
      setActiveTable(null);
    }

    if (primary?.customerId || primary?.customerName) {
      setCustomerState({
        id: primary.customerId || 'walk-in',
        name: primary.customerName || 'Walk-in',
        phone: primary.customerPhone || '',
      } as unknown as Customer);
    }
  }, []);

  const resumeOrder = useCallback(
    async (id: string) => {
      await resumeOrders([id]);
    },
    [resumeOrders]
  );

  const buildOrderPayload = useCallback(() => {
    const itemsPayload = items.map((it) => ({
      ...(it.backendId ? { id: it.backendId } : {}),
      ...(it.productId ? { productId: it.productId } : {}),
      ...(it.dealId ? { dealId: it.dealId } : {}),
      name: it.name,
      sku: it.sku,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      discount: it.discount || 0,
      note: it.note || '',
      sendToKitchen: it.sendToKitchen !== false,
    }));

    return {
      items: itemsPayload,
      customerId:
        customerState && customerState.id !== 'walk-in' ? customerState.id : undefined,
      customerName: customerState?.name || '',
      customerPhone: customerState?.phone || '',
      orderType: toBackendOrderType(orderType),
      tableId: orderType === 'dine_in' ? activeTable?.id : undefined,
      tableName: orderType === 'dine_in' ? activeTable?.name : '',
      discount: orderDiscount || 0,
      note: note || '',
    };
  }, [items, customerState, orderType, activeTable, orderDiscount, note]);

  const sendToKitchen = useCallback(
    async (orderId?: string): Promise<SendResult> => {
      if (!items.length) return { ok: false, message: 'Cart is empty.' };
      try {
        const targetId = orderId || editingOrderId || undefined;

        if (!targetId && editingOrderIds.length > 1) {
          const newItems = items.filter((it) => !it.backendId);
          if (!newItems.length) {
            return { ok: false, message: 'No new items added.' };
          }
          const payload = buildOrderPayload();
          const filteredPayload = {
            ...payload,
            items: payload.items.filter((it) => !it.id),
          };
          const res = await salesService.createOrder(filteredPayload);
          return { ok: true, order: res };
        }

        const payload = buildOrderPayload();
        const res = targetId
          ? await salesService.updateOrder(targetId, payload)
          : await salesService.createOrder(payload);

        setItems([]);
        resetMeta();
        return { ok: true, order: res };
      } catch (err: any) {
        return { ok: false, message: err?.message || 'Failed to send order to kitchen.' };
      }
    },
    [items, buildOrderPayload, editingOrderId, editingOrderIds.length, resetMeta]
  );

  const completeSale = useCallback(
    async ({
      payments,
      cashierId,
      cashierName,
    }: {
      payments: PaymentPart[];
      cashierId: string;
      cashierName: string;
    }) => {
      if (!items.length) return;
      setCompleting(true);
      try {
        const linesPayload = items.map((it) => ({
          ...(it.productId ? { productId: it.productId } : {}),
          ...(it.dealId ? { dealId: it.dealId } : {}),
          name: it.name,
          sku: it.sku,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          discount: it.discount || 0,
          taxRate: it.taxRate || 0,
        }));

        const paymentsPayload = payments.map((p: any) => ({
          method: p.method,
          amount: p.amount,
          received: p.received ?? p.amount,
          change: p.change ?? 0,
        }));

        const res = await http.post<any>('/sales', {
          lines: linesPayload,
          payments: paymentsPayload,
          discount: orderDiscount || 0,
          customerId:
            customerState && customerState.id !== 'walk-in'
              ? customerState.id
              : undefined,
          customerName: customerState?.name || 'Walk-in Customer',
          customerPhone: customerState?.phone || '',
          orderType: toBackendOrderType(orderType),
          note: note || '',
          orderId: editingOrderId || undefined,
          orderIds: editingOrderIds.length ? editingOrderIds : undefined,
          cashierId,
          cashierName,
        });

        setLastSale(res);
        setItems([]);
        resetMeta();
      } finally {
        setCompleting(false);
      }
    },
    [items, orderDiscount, customerState, orderType, note, editingOrderId, editingOrderIds, resetMeta]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totals,
      customer: customerState,
      note,
      orderType,
      activeTable,
      orderDiscount,
      editingOrderId,
      editingOrderIds,
      completing,
      lastSale,
      activeOrders,
      addProduct,
      addDealItem,
      setQuantity,
      changeQuantity,
      setUnitPrice,
      setItemDiscount,
      setItemSendToKitchen,
      removeItem,
      clearCart,
      setCustomer,
      setNote,
      setOrderType,
      setActiveTable,
      setOrderDiscount,
      sendToKitchen,
      completeSale,
      resumeOrder,
      resumeOrders,
      startNewSale,
    }),
    [
      items,
      totals,
      customerState,
      note,
      orderType,
      activeTable,
      orderDiscount,
      editingOrderId,
      editingOrderIds,
      completing,
      lastSale,
      activeOrders,
      addProduct,
      addDealItem,
      setQuantity,
      changeQuantity,
      setUnitPrice,
      setItemDiscount,
      setItemSendToKitchen,
      removeItem,
      clearCart,
      setCustomer,
      sendToKitchen,
      completeSale,
      resumeOrder,
      resumeOrders,
      startNewSale,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}