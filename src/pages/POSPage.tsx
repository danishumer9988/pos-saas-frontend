import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import { POSHeader } from '../components/pos/POSHeader';
import { CategoryGrid, getCategoryColor } from '../components/pos/CategoryGrid';
import { ProductGrid } from '../components/pos/ProductGrid';
import { VariantPicker } from '../components/pos/VariantPicker';
import { CartPanel } from '../components/pos/CartPanel';
import { CustomerSelector } from '../components/pos/CustomerSelector';
import { TablePicker, type TableSelection } from '../components/pos/TablePicker';
import { DiscountDialog } from '../components/pos/DiscountDialog';
import { DealsPopup } from '../components/pos/DealsPopup';
import { PaymentDialog } from '../components/pos/PaymentDialog';
import { SaleSuccessDialog } from '../components/pos/SaleSuccessDialog';
import { ShortcutHelpDialog } from '../components/pos/ShortcutHelpDialog';
import { ConfirmDialog } from '../components/modals/ConfirmDialog';
import { useAsync } from '../hooks/useAsync';
import { useDebouncedValue } from '../hooks/useDebounce';
import { useBarcodeScanner, useHotkeys } from '../hooks/useHotkeys';
import { catalogService } from '../services/catalogService';
import { salesService } from '../services/salesService';
import { toUserMessage } from '../services/errors';
import { useCart } from '../contexts/CartContext';
import { useSettings } from '../contexts/SettingsContext';
import { useToast } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';
import { formatMoney } from '../utils/currency';
import { printKitchenTicket, printOrderCounterReceipt } from '../utils/printService';
import type { PaymentPart, Product, ProductVariant, Category } from '../types/domain';
import type { CartItem } from '../types/pos';

export function POSPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { settings } = useSettings();
  const toast = useToast();
  const { user } = useAuth();
  const cart = useCart();
  const searchRef = useRef<HTMLInputElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const [term, setTerm] = useState('');
  const debounced = useDebouncedValue(term, 150);
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);
  const [categoryColor, setCategoryColor] = useState<string>('#0f766e');
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);

  const [variantProduct, setVariantProduct] = useState<Product | null>(null);
  const [variantAnchor, setVariantAnchor] = useState<HTMLElement | null>(null);

  const [customerOpen, setCustomerOpen] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [dealsOpen, setDealsOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const handledOrderRef = useRef<string | null>(null);
  const pendingCheckoutRef = useRef(false);

  const orderIdsParamRaw = searchParams.get('orderIds');
  const orderIdParam = searchParams.get('orderId');
  const checkoutParam = searchParams.get('checkout') === '1';
  const tableIdParam = searchParams.get('tableId');
  const tableNameParam = searchParams.get('tableName');

  const shortcuts = settings.pos.shortcuts;
  const catalogue = useAsync(() => catalogService.listProducts({ status: 'active' }), []);
  const categories = useAsync(() => catalogService.listCategories(), []);
  const dealsData = useAsync(() => catalogService.listDeals(), []);

  const categoriesWithCount = useMemo(() => {
    const cats = categories.data ?? [];
    const prods = catalogue.data ?? [];
    return cats.map(c => ({ ...c, productCount: prods.filter(p => p.categoryId === c.id).length }));
  }, [categories.data, catalogue.data]);

  const searchResults = useMemo(() => {
    const rows = catalogue.data ?? [];
    const query = debounced.trim().toLowerCase();
    if (!query) return [];
    return rows.filter((product) => (product.name + ' ' + product.sku).toLowerCase().includes(query));
  }, [catalogue.data, debounced]);

  const categoryProducts = useMemo(() => {
    const rows = catalogue.data ?? [];
    if (!activeCategory) return [];
    return rows.filter(p => p.categoryId === activeCategory.id);
  }, [catalogue.data, activeCategory]);

  useEffect(() => {
    let ids: string[] = [];
    if (orderIdsParamRaw) {
      ids = orderIdsParamRaw.split(',').map((s) => s.trim()).filter(Boolean);
    } else if (orderIdParam) {
      ids = [orderIdParam];
    }
    if (!ids.length) return;

    const key = ids.join(',');
    if (handledOrderRef.current === key) return;
    handledOrderRef.current = key;
    pendingCheckoutRef.current = checkoutParam;

    void cart.resumeOrders(ids).catch((err) => {
      toast.error('Failed to load order', toUserMessage(err));
    });

    const next = new URLSearchParams(searchParams);
    next.delete('orderId');
    next.delete('orderIds');
    next.delete('checkout');
    next.delete('edit');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderIdsParamRaw, orderIdParam]);

  useEffect(() => {
    if (!pendingCheckoutRef.current) return;
    if (cart.items.length > 0) {
      pendingCheckoutRef.current = false;
      setPaymentOpen(true);
    }
  }, [cart.items.length]);

  useEffect(() => {
    if (!tableIdParam) return;
    const name = tableNameParam || '';
    void handleTableSelect({ id: tableIdParam, name, status: 'free' });
    const next = new URLSearchParams(searchParams);
    next.delete('tableId');
    next.delete('tableName');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tableIdParam]);

  const addResult = (result: { ok: boolean; message?: string; }) => {
    if (!result.ok && result.message) toast.warning('Check the cart', result.message);
  };

  const selectProduct = (product: Product, anchorEl: HTMLElement) => {
    if (product.hasVariants) {
      setVariantProduct(product);
      setVariantAnchor(anchorEl);
      return;
    }
    addResult(cart.addProduct(product));
    setCategoryModalOpen(false);
    setTerm('');
    searchRef.current?.focus();
  };

  const closeVariantPicker = () => {
    setVariantProduct(null);
    setVariantAnchor(null);
  };

  const selectVariant = (product: Product, variant: ProductVariant) => {
    addResult(cart.addProduct(product, variant));
    setVariantProduct(null);
    setVariantAnchor(null);
    setCategoryModalOpen(false);
    setTerm('');
    searchRef.current?.focus();
  };

  const handleSelectDeal = (deal: any) => {
    if (!deal || !deal.components || deal.components.length === 0) {
      toast.error('Invalid deal', 'This deal has no components.');
      return;
    }
    const dealCartItem: CartItem = {
      key: 'deal-' + deal.id + '-' + Date.now(),
      productId: null,
      name: '[DEAL] ' + deal.name,
      sku: 'DEAL-' + String(deal.id).substring(0, 8),
      unit: 'deal',
      unitPrice: deal.price,
      originalPrice: deal.price,
      quantity: 1,
      discount: 0,
      taxRate: 0,
      taxInclusive: false,
      availableStock: 9999,
      imageUrl: '',
      dealId: deal.id,
      dealName: deal.name,
      dealComponents: deal.components.map((c: any) => ({
        productId: c.productId,
        productName: c.productName,
        quantity: c.quantity,
        variantSku: c.variantSku,
        variantLabel: c.variantLabel,
      })),
    };
    cart.addDealItem(dealCartItem);
    setDealsOpen(false);
    toast.success('Deal added', deal.name);
  };

  const scan = async (code: string) => {
    try {
      const match = await catalogService.findByBarcode(code);
      if (!match) { toast.error('Unknown barcode', 'Nothing matches "' + code + '".'); return; }
      const variant = match.variantId ? match.product.variants.find((v: any) => v.id === match.variantId) : undefined;
      if (match.product.hasVariants && !variant) {
        setVariantProduct(match.product);
        setVariantAnchor(document.body as HTMLElement);
        return;
      }
      addResult(cart.addProduct(match.product, variant));
      setTerm('');
    } catch (error) {
      toast.error('Scan failed', toUserMessage(error));
    }
  };

  useBarcodeScanner(scan, true);

  const validateAndProceed = async (action: 'kitchen' | 'pay') => {
    if (cart.items.length === 0) return;
    if (cart.orderType === 'dine_in' && !cart.activeTable) { setTableOpen(true); return; }
    if (!cart.customer) {
      toast.warning('Customer Required', 'Please attach a customer or select Walk-in.');
      setCustomerOpen(true);
      return;
    }
    if (action === 'kitchen') {
      const wasEditing = cart.editingOrderIds.length === 1;
      const result = await cart.sendToKitchen(cart.editingOrderId || undefined);
      if (result.ok) {
        if (result.order) {
          printKitchenTicket(result.order);
          printOrderCounterReceipt(result.order);
        }
        toast.success('Order Placed', wasEditing ? 'Order updated.' : 'Order placed successfully.');
      } else if (result.message) {
        toast.error('Failed', result.message);
      }
    } else {
      setPaymentOpen(true);
    }
  };

  useHotkeys({
    [shortcuts.help]: () => setHelpOpen(true),
    [shortcuts.searchProduct]: () => searchRef.current?.focus(),
    [shortcuts.searchCustomer]: () => setCustomerOpen(true),
    [shortcuts.customerPanel]: () => setCustomerOpen(true),
    [shortcuts.holdSale]: () => { void validateAndProceed('kitchen'); },
    [shortcuts.discount]: () => cart.items.length && setDiscountOpen(true),
    [shortcuts.payment]: () => { void validateAndProceed('pay'); },
    [shortcuts.complete]: () => { void validateAndProceed('pay'); },
    [shortcuts.newSale]: () => { cart.startNewSale(); setActiveCategory(null); setTerm(''); },
    Escape: () => {
      setVariantProduct(null); setVariantAnchor(null);
      setCustomerOpen(false); setTableOpen(false);
      setDiscountOpen(false); setDealsOpen(false); setPaymentOpen(false); setHelpOpen(false);
      setCategoryModalOpen(false);
    },
  });

  const completeSale = async (payments: PaymentPart[]) => {
    setPaymentError(null);
    if (!user || !user.id) {
      setPaymentError('Authentication error. Please log in again.');
      return;
    }
    try {
      await cart.completeSale({
        payments,
        cashierId: user.id,
        cashierName: user.name ?? user.email ?? 'Cashier',
      });
      setPaymentOpen(false);
      setCartOpen(false);
    } catch (error) {
      setPaymentError(toUserMessage(error));
    }
  };

  const handleTableSelect = async (table: TableSelection) => {
    cart.setActiveTable({ id: table.id, name: table.name });
    setTableOpen(false);

    try {
      const list = await salesService.listOrders();
      const tableOrders = list.filter((o: any) => {
        const tid = String(o.tableId ?? o.table_id ?? '');
        const st = String(o.status || '').toLowerCase();
        return tid === String(table.id) && !['completed', 'cancelled'].includes(st);
      });
      const refOrder = tableOrders[0];
      if (refOrder) {
        const cname = refOrder.customerName || refOrder.customer_name || '';
        const cphone = refOrder.customerPhone || refOrder.customer_phone || '';
        const cid = refOrder.customerId || refOrder.customer_id || '';
        if (cname || cphone) {
          cart.setCustomer({
            id: cid || 'walk-in',
            name: cname || 'Walk-in',
            phone: cphone || '',
          });
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const cartPanel = (
        <CartPanel
      items={cart.items}
      totals={cart.totals}
      customer={cart.customer}
      note={cart.note}
      orderType={cart.orderType}
      allowPriceOverride={settings.pos.allowPriceOverride}
      onQuantity={(key, quantity) => addResult(cart.setQuantity(key, quantity))}
      onStep={(key, delta) => addResult(cart.changeQuantity(key, delta))}
      onPrice={(key, price) => addResult(cart.setUnitPrice(key, price))}
      onLineDiscount={cart.setItemDiscount}
      onToggleSendToKitchen={cart.setItemSendToKitchen}
      onRemove={cart.removeItem}
      onClear={() => setClearOpen(true)}
      onOpenCustomer={() => setCustomerOpen(true)}
      onOpenDiscount={() => setDiscountOpen(true)}
      onSendToKitchen={() => { void validateAndProceed('kitchen'); }}
      onPay={() => { void validateAndProceed('pay'); }}
      onNoteChange={cart.setNote}
      onOrderTypeChange={(type) => {
        cart.setOrderType(type);
        if (type === 'dine_in') { setTableOpen(true); } else { cart.setActiveTable(null); }
      }}
      onTableClick={() => setTableOpen(true)}
      tableName={cart.activeTable?.name}
    />
  );

  const showSearchResults = term.trim().length > 0;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
      <Box sx={{ flexShrink: 0 }}>
        <POSHeader
          dealsCount={dealsData.data?.length ?? 0}
          onOpenDeals={() => setDealsOpen(true)}
          onOpenHelp={() => setHelpOpen(true)}
          activeCategoryName={activeCategory?.name}
          onBack={() => { setActiveCategory(null); setTerm(''); setCategoryModalOpen(false); }}
          term={term}
          onTermChange={setTerm}
          onSearchSubmit={(value) => value && scan(value)}
          searchRef={searchRef}
          shortcutLabel={shortcuts.searchProduct}
        />
      </Box>

      <Box sx={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden', alignItems: 'stretch' }}>
        <Box sx={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {showSearchResults ? (
            <>
              <Box sx={{ p: 1.5, pb: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>Search Results</Typography>
                <Button size="small" onClick={() => setTerm('')} startIcon={<CloseIcon />}>Clear</Button>
              </Box>
              <ProductGrid products={searchResults} loading={catalogue.loading} error={catalogue.error} onRetry={catalogue.reload} onSelect={selectProduct} size={settings.pos.gridSize} />
            </>
          ) : (
            <CategoryGrid
              categories={categoriesWithCount}
              onSelect={(cat, index) => {
                setActiveCategory(cat);
                setCategoryColor(getCategoryColor(index, cat.color));
                setCategoryModalOpen(true);
                setTerm('');
              }}
            />
          )}
        </Box>

        <Box sx={{ width: { md: 320, lg: 380 }, flexShrink: 0, borderLeft: 1, borderColor: 'divider', display: { xs: 'none', md: 'block' }, minHeight: 0, overflow: 'hidden' }}>
          {cartPanel}
        </Box>
      </Box>

      {isMobile && (
        <Box sx={{ position: 'sticky', bottom: 0, p: 1.5, borderTop: 1, borderColor: 'divider', bgcolor: 'background.paper', flexShrink: 0 }}>
          <Button fullWidth size="large" variant="contained" onClick={() => setCartOpen(true)} startIcon={<Badge badgeContent={cart.totals.quantity} color="error"><ShoppingCartOutlinedIcon fontSize="small" /></Badge>}>
            <Typography component="span" variant="button" sx={{ ml: 1 }}>View order · {formatMoney(cart.totals.total)}</Typography>
          </Button>
        </Box>
      )}

      <Drawer anchor="bottom" open={cartOpen && isMobile} onClose={() => setCartOpen(false)} PaperProps={{ sx: { height: '88vh', borderTopLeftRadius: 12, borderTopRightRadius: 12 } }}>
        {cartPanel}
      </Drawer>

      <Dialog
        open={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { height: 'auto', maxHeight: '75vh', display: 'flex', flexDirection: 'column' } }}
        sx={{
          '& .MuiDialog-container': {
            justifyContent: 'center',
            paddingLeft: { md: '260px' },
            paddingRight: { md: '380px' },
          }
        }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1.5, borderBottom: 1, borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: categoryColor }} />
            {activeCategory?.name} Menu
          </Box>
          <IconButton onClick={() => setCategoryModalOpen(false)} size="small"><CloseIcon /></IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 0, flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
          <Box sx={{ maxHeight: 'calc(4 * 150px)', overflowY: 'auto' }}>
            <ProductGrid products={categoryProducts} loading={catalogue.loading} error={catalogue.error} onRetry={catalogue.reload} onSelect={selectProduct} size={settings.pos.gridSize} />
          </Box>
        </DialogContent>
      </Dialog>

      <VariantPicker
        product={variantProduct}
        anchorEl={variantAnchor}
        onClose={closeVariantPicker}
        onSelect={selectVariant}
      />

      <TablePicker
        open={tableOpen}
        onClose={() => setTableOpen(false)}
        onSelect={handleTableSelect}
      />

      <CustomerSelector
        open={customerOpen}
        onClose={() => setCustomerOpen(false)}
        onSelect={(customer) => {
          cart.setCustomer(customer);
          setCustomerOpen(false);
          if (customer && customer.id !== 'walk-in') toast.success('Customer Attached', customer.name + ' (' + customer.phone + ')');
          else if (customer) toast.info('Walk-in Selected', 'No customer details will be attached.');
          else toast.info('Walk-in Customer', 'Customer removed.');
        }}
      />

      <DiscountDialog open={discountOpen} netAmount={cart.totals.subtotal - cart.totals.lineDiscount} current={cart.orderDiscount} onClose={() => setDiscountOpen(false)} onApply={(amount) => { cart.setOrderDiscount(amount); setDiscountOpen(false); }} />

      <DealsPopup open={dealsOpen} deals={dealsData.data ?? []} onClose={() => setDealsOpen(false)} onSelectDeal={handleSelectDeal} />

      <PaymentDialog open={paymentOpen} totals={cart.totals} customer={cart.customer} enabledMethods={settings.payments} submitting={cart.completing} errorMessage={paymentError} onClose={() => setPaymentOpen(false)} onComplete={completeSale} />

      <SaleSuccessDialog sale={cart.lastSale} onNewSale={() => { cart.startNewSale(); setActiveCategory(null); setTerm(''); setCategoryModalOpen(false); }} />

      <ShortcutHelpDialog open={helpOpen} shortcuts={shortcuts} onClose={() => setHelpOpen(false)} />

      <ConfirmDialog open={clearOpen} title="Remove all items?" description="This clears the current order." confirmLabel="Clear order" tone="danger" onConfirm={() => { cart.clearCart(); setClearOpen(false); }} onClose={() => setClearOpen(false)} />
    </Box>
  );
}