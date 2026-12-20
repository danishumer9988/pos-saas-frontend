import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { StatusChip } from '../../components/common/StatusChip';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { ExportDialog } from '../../components/modals/ExportDialog';
import { useAsync } from '../../hooks/useAsync';
import { catalogService } from '../../services/catalogService';
import { http } from '../../services/real/http';
import { useToast } from '../../contexts/ToastContext';
import { formatMoney, formatNumber } from '../../utils/currency';
import { daysAgoInput, todayInput } from '../../utils/datetime';
import { exportRows } from '../../utils/dataExport';

type ReportsTab = 'sales' | 'inventory' | 'purchases' | 'profit' | 'tax';

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

async function fetchList<T = any>(path: string, query?: Record<string, any>): Promise<T[]> {
  const collected: T[] = [];
  let page = 1;
  while (page <= 10) {
    const res: any = await http.get(path, {
      query: { ...(query || {}), page, page_size: 200 },
    });
    if (Array.isArray(res)) return res as T[];
    const rows: T[] = (res?.rows ?? []) as T[];
    collected.push(...rows);
    const total = Number(res?.total ?? rows.length);
    if (!rows.length || collected.length >= total) break;
    page += 1;
  }
  return collected;
}

function pnum(v: any): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
const getCost = (p: any) => pnum(p.costPrice ?? p.cost_price);
const getSalePrice = (p: any) => pnum(p.salePrice ?? p.sale_price);
const getStock = (p: any) => pnum(p.stock);
const getReserved = (p: any) => pnum(p.reserved);
const getReorder = (p: any) => pnum(p.reorderLevel ?? p.reorder_level);
const getOngoing = (p: any) => Boolean(p.isOngoing ?? p.is_ongoing);
const getCategory = (p: any) => String(p.categoryName ?? p.category_name ?? 'Uncategorized');
const getUnit = (p: any) => String(p.unit || 'Piece');

function dayOf(value?: string | null): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function inRange(day: string, from: string, to: string): boolean {
  if (!day) return false;
  if (from && day < from) return false;
  if (to && day > to) return false;
  return true;
}

function ReportActions({
  filename,
  title,
  rows,
  columns,
  withDateRange,
  defaultFrom,
  defaultTo,
}: {
  filename: string;
  title: string;
  rows: any[];
  columns: { header: string; value: (row: any) => any }[];
  withDateRange?: boolean;
  defaultFrom?: string;
  defaultTo?: string;
}) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  return (
    <Stack direction="row" spacing={1} justifyContent="flex-end">
      <Button
        variant="outlined"
        color="inherit"
        startIcon={<PrintOutlinedIcon fontSize="small" />}
        onClick={() => window.print()}
      >
        Print
      </Button>
      <Button
        variant="contained"
        startIcon={<FileDownloadOutlinedIcon fontSize="small" />}
        onClick={() => setOpen(true)}
        disabled={rows.length === 0}
      >
        Export
      </Button>
      <ExportDialog
        open={open}
        title={title}
        rowCount={rows.length}
        withDateRange={withDateRange}
        defaultFrom={defaultFrom}
        defaultTo={defaultTo}
        onClose={() => setOpen(false)}
        onExport={({ format }) => {
          exportRows(filename, rows, columns, format);
          toast.success('Export ready', 'Your report has been downloaded.');
        }}
      />
    </Stack>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Sales tab                                   */
/* -------------------------------------------------------------------------- */

type SalesGroupBy = 'day' | 'cashier' | 'product' | 'category' | 'customer' | 'method';
interface SalesRow {
  label: string;
  transactions: number;
  quantity: number;
  revenue: number;
}
const SALES_GROUPS: { value: SalesGroupBy; label: string }[] = [
  { value: 'day', label: 'By day' },
  { value: 'cashier', label: 'By cashier' },
  { value: 'product', label: 'By product' },
  { value: 'category', label: 'By category' },
  { value: 'customer', label: 'By customer' },
  { value: 'method', label: 'By payment method' },
];

function SalesReportTab() {
  const [from, setFrom] = useState(daysAgoInput(29));
  const [to, setTo] = useState(todayInput());
  const [groupBy, setGroupBy] = useState<SalesGroupBy>('day');

  const data = useAsync(async () => {
    const [products, sales] = await Promise.all([
      catalogService.listProducts({}),
      fetchList<any>('/sales'),
    ]);
    return { products: (products ?? []) as any[], sales };
  }, []);

  const products = data.data?.products ?? [];
  const sales = data.data?.sales ?? [];

  const rows = useMemo<SalesRow[]>(() => {
    const categoryById = new Map<string, string>();
    for (const p of products) categoryById.set(String(p.id), getCategory(p));

    const map = new Map<
      string,
      { tx: Set<string>; quantity: number; revenue: number }
    >();

    const add = (label: string, saleId: string, quantity: number, revenue: number) => {
      if (!map.has(label)) map.set(label, { tx: new Set(), quantity: 0, revenue: 0 });
      const g = map.get(label)!;
      g.tx.add(saleId);
      g.quantity += quantity;
      g.revenue += revenue;
    };

    for (const sale of sales) {
      const status = String(sale.status || '').toLowerCase();
      if (status === 'cancelled') continue;
      const day = dayOf(sale.createdAt ?? sale.created_at);
      if (!inRange(day, from, to)) continue;
      const saleId = String(sale.id);
      const lines: any[] = sale.lines || [];
      const payments: any[] = sale.payments || [];
      const total = pnum(sale.total);
      const totalQty = lines.reduce((s, l) => s + pnum(l.quantity), 0);

      if (groupBy === 'day') {
        add(day || 'Unknown', saleId, totalQty, total);
      } else if (groupBy === 'cashier') {
        add(sale.cashierName || sale.cashier_name || 'Unassigned', saleId, totalQty, total);
      } else if (groupBy === 'customer') {
        add(sale.customerName || sale.customer_name || 'Walk-in', saleId, totalQty, total);
      } else if (groupBy === 'product') {
        for (const line of lines) {
          const label = line.name || line.sku || 'Item';
          add(label, saleId, pnum(line.quantity), pnum(line.total));
        }
      } else if (groupBy === 'category') {
        for (const line of lines) {
          const pid = line.productId ? String(line.productId) : '';
          const label = pid ? categoryById.get(pid) || 'Uncategorized' : 'Deals / Other';
          add(label, saleId, pnum(line.quantity), pnum(line.total));
        }
      } else if (groupBy === 'method') {
        for (const payment of payments) {
          add(
            String(payment.method || 'other').replace(/_/g, ' '),
            saleId,
            0,
            pnum(payment.amount)
          );
        }
      }
    }

    return Array.from(map.entries()).map(([label, g]) => ({
      label,
      transactions: g.tx.size,
      quantity: g.quantity,
      revenue: g.revenue,
    }));
  }, [sales, products, from, to, groupBy]);

  const totals = useMemo(
    () => ({
      revenue: rows.reduce((s, r) => s + r.revenue, 0),
      transactions: rows.reduce((s, r) => s + r.transactions, 0),
      quantity: rows.reduce((s, r) => s + r.quantity, 0),
    }),
    [rows]
  );

  const chartData = useMemo(
    () =>
      groupBy === 'day'
        ? [...rows].sort((a, b) => (a.label < b.label ? -1 : 1))
        : [...rows].sort((a, b) => b.revenue - a.revenue).slice(0, 10),
    [rows, groupBy]
  );

  const columns: DataTableColumn<SalesRow>[] = [
    {
      id: 'label',
      label:
        SALES_GROUPS.find((g) => g.value === groupBy)?.label.replace('By ', '') ?? 'Group',
      sortValue: (r) => r.label,
      render: (r) => r.label,
    },
    {
      id: 'transactions',
      label: 'Transactions',
      align: 'right',
      sortValue: (r) => r.transactions,
      render: (r) => formatNumber(r.transactions),
    },
    {
      id: 'quantity',
      label: 'Units',
      align: 'right',
      sortValue: (r) => r.quantity,
      render: (r) => formatNumber(r.quantity),
    },
    {
      id: 'revenue',
      label: 'Revenue',
      align: 'right',
      sortValue: (r) => r.revenue,
      render: (r) => (
        <Typography variant="body2" fontWeight={700}>
          {formatMoney(r.revenue)}
        </Typography>
      ),
    },
    {
      id: 'share',
      label: 'Share',
      align: 'right',
      render: (r) =>
        `${totals.revenue ? ((r.revenue / totals.revenue) * 100).toFixed(1) : '0.0'}%`,
    },
  ];

  return (
    <Box>
      <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
        <ReportActions
          filename="sales-report"
          title="Export sales report"
          rows={rows}
          withDateRange
          defaultFrom={from}
          defaultTo={to}
          columns={[
            { header: 'Group', value: (r) => r.label },
            { header: 'Transactions', value: (r) => r.transactions },
            { header: 'Units', value: (r) => r.quantity },
            { header: 'Revenue', value: (r) => r.revenue },
          ]}
        />
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
          gap: 2,
          mb: 2,
        }}
      >
        {[
          { label: 'Revenue', value: formatMoney(totals.revenue) },
          { label: 'Transactions', value: formatNumber(totals.transactions) },
          { label: 'Units sold', value: formatNumber(totals.quantity) },
        ].map((card) => (
          <Card key={card.label} sx={{ borderRadius: 2 }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary">
                {card.label}
              </Typography>
              <Typography variant="h3">{card.value}</Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <SectionCard
        title="Revenue"
        subheader={groupBy === 'day' ? 'Daily revenue across the range' : 'Top ten by revenue'}
        sx={{ mb: 2 }}
      >
        <Box sx={{ height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
              <YAxis
                tick={{ fontSize: 11 }}
                tickFormatter={(value) => formatNumber(Number(value))}
                width={70}
              />
              <ChartTooltip formatter={(value: number) => formatMoney(value)} />
              <Bar dataKey="revenue" name="Revenue" fill="#0f766e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Box>
      </SectionCard>

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => row.label}
        loading={data.loading}
        error={data.error}
        onRetry={data.reload}
        rowLabel="rows"
        initialSort={{ columnId: 'revenue', direction: 'desc' }}
        emptyTitle="No sales in this range"
        emptyDescription="Widen the date range to see results."
        toolbar={
          <>
            <TextField
              type="date"
              label="From"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              type="date"
              label="To"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              select
              label="Group by"
              value={groupBy}
              onChange={(event) => setGroupBy(event.target.value as SalesGroupBy)}
              sx={{ minWidth: 190 }}
            >
              {SALES_GROUPS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          </>
        }
      />
    </Box>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Inventory tab                                 */
/* -------------------------------------------------------------------------- */

type InventoryView = 'stock' | 'low' | 'out' | 'valuation' | 'fast' | 'slow' | 'ongoing';
interface InvRow {
  id: string;
  name: string;
  sku: string;
  category: string;
  unit: string;
  stock: number;
  reserved: number;
  available: number;
  minimum: number;
  reorderLevel: number;
  costValue: number;
  retailValue: number;
  sold: number;
  isOngoing: boolean;
  status: 'in_stock' | 'low_stock' | 'out_of_stock' | 'ongoing';
}

const INV_VIEWS: { value: InventoryView; label: string }[] = [
  { value: 'stock', label: 'Stock on hand' },
  { value: 'low', label: 'Low stock' },
  { value: 'out', label: 'Out of stock' },
  { value: 'valuation', label: 'Valuation' },
  { value: 'fast', label: 'Fast movers' },
  { value: 'slow', label: 'Slow movers' },
  { value: 'ongoing', label: 'Ongoing items' },
];

function InventoryReportTab() {
  const [view, setView] = useState<InventoryView>('stock');

  const data = useAsync(async () => {
    const [products, sales] = await Promise.all([
      catalogService.listProducts({}),
      fetchList<any>('/sales'),
    ]);
    return { products: (products ?? []) as any[], sales };
  }, []);

  const products = data.data?.products ?? [];
  const sales = data.data?.sales ?? [];

  const allRows = useMemo<InvRow[]>(() => {
    const byId = new Map<string, any>();
    const bySku = new Map<string, any>();
    const byName = new Map<string, any>();
    for (const p of products) {
      byId.set(String(p.id), p);
      if (p.sku) bySku.set(String(p.sku), p);
      if (p.name) byName.set(String(p.name).toLowerCase(), p);
    }

    // Units sold from real sales (excluding cancelled)
    const soldMap = new Map<string, number>();
    for (const sale of sales) {
      const status = String(sale.status || '').toLowerCase();
      if (status === 'cancelled') continue;
      const lines: any[] = sale.lines || [];
      for (const line of lines) {
        let pid = line.productId ? String(line.productId) : '';
        if (!pid && line.sku) {
          const p = bySku.get(String(line.sku));
          if (p) pid = String(p.id);
        }
        if (!pid && line.name) {
          const p = byName.get(String(line.name).toLowerCase());
          if (p) pid = String(p.id);
        }
        if (!pid) continue;
        soldMap.set(pid, (soldMap.get(pid) ?? 0) + pnum(line.quantity));
      }
    }

    return products.map((p) => {
      const id = String(p.id);
      const isOngoing = getOngoing(p);
      const stock = isOngoing ? 0 : getStock(p);
      const reserved = isOngoing ? 0 : getReserved(p);
      const available = isOngoing ? 0 : Math.max(stock - reserved, 0);
      const reorderLevel = isOngoing ? 0 : getReorder(p);
      const minimum = isOngoing ? 0 : pnum(p.minimumStock ?? p.minimum_stock);
      const sold = soldMap.get(id) ?? 0;
      const costValue = stock * getCost(p);
      const retailValue = stock * getSalePrice(p);

      let status: InvRow['status'] = 'in_stock';
      if (isOngoing) status = 'ongoing';
      else if (stock <= 0) status = 'out_of_stock';
      else if (reorderLevel > 0 && stock <= reorderLevel) status = 'low_stock';

      return {
        id,
        name: String(p.name || ''),
        sku: String(p.sku || ''),
        category: getCategory(p),
        unit: getUnit(p),
        stock,
        reserved,
        available,
        minimum,
        reorderLevel,
        costValue,
        retailValue,
        sold,
        isOngoing,
        status,
      };
    });
  }, [products, sales]);

  const viewRows = useMemo<InvRow[]>(() => {
    const stockItems = allRows.filter((r) => !r.isOngoing);
    if (view === 'stock') return stockItems;
    if (view === 'low') return stockItems.filter((r) => r.status === 'low_stock');
    if (view === 'out') return stockItems.filter((r) => r.status === 'out_of_stock');
    if (view === 'valuation')
      return [...stockItems].sort((a, b) => b.costValue - a.costValue);
    if (view === 'ongoing') return allRows.filter((r) => r.isOngoing).sort((a, b) => b.sold - a.sold);
    if (view === 'fast')
      return [...allRows].filter((r) => r.sold > 0).sort((a, b) => b.sold - a.sold);
    // slow
    return [...allRows].sort((a, b) => a.sold - b.sold);
  }, [allRows, view]);

  const stockRows = useMemo(() => allRows.filter((r) => !r.isOngoing), [allRows]);

  const totals = useMemo(() => {
    const moversView = view === 'fast' || view === 'slow' || view === 'ongoing';
    const units = moversView
      ? viewRows.reduce((s, r) => s + r.sold, 0)
      : viewRows.reduce((s, r) => s + r.stock, 0);
    return {
      units,
      unitsLabel: moversView ? 'Units sold in view' : 'Units in view',
      cost: stockRows.reduce((s, r) => s + r.costValue, 0),
      retail: stockRows.reduce((s, r) => s + r.retailValue, 0),
      ongoingCount: allRows.filter((r) => r.isOngoing).length,
    };
  }, [viewRows, stockRows, allRows, view]);

  const columns: DataTableColumn<InvRow>[] = [
    {
      id: 'name',
      label: 'Product',
      sortValue: (r) => r.name,
      render: (r) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" fontWeight={600} noWrap>
            {r.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {r.sku} · {r.category}
          </Typography>
        </Box>
      ),
    },
    {
      id: 'type',
      label: 'Type',
      width: 100,
      render: (r) =>
        r.isOngoing ? (
          <Chip size="small" label="Ongoing" color="info" />
        ) : (
          <Chip size="small" label="Stock" variant="outlined" />
        ),
    },
    {
      id: 'stock',
      label: 'On hand',
      align: 'right',
      sortValue: (r) => r.stock,
      render: (r) => (r.isOngoing ? '—' : `${formatNumber(r.stock)} ${r.unit}`),
    },
    {
      id: 'reserved',
      label: 'Reserved',
      align: 'right',
      optional: true,
      render: (r) => (r.isOngoing ? '—' : formatNumber(r.reserved)),
    },
    {
      id: 'available',
      label: 'Available',
      align: 'right',
      sortValue: (r) => r.available,
      render: (r) => (r.isOngoing ? '—' : formatNumber(r.available)),
    },
    {
      id: 'reorder',
      label: 'Reorder level',
      align: 'right',
      optional: true,
      render: (r) => (r.isOngoing ? '—' : formatNumber(r.reorderLevel)),
    },
    {
      id: 'sold',
      label: 'Units sold',
      align: 'right',
      sortValue: (r) => r.sold,
      render: (r) => formatNumber(r.sold),
    },
    {
      id: 'cost',
      label: 'Cost value',
      align: 'right',
      sortValue: (r) => r.costValue,
      render: (r) => formatMoney(r.costValue),
    },
    {
      id: 'retail',
      label: 'Retail value',
      align: 'right',
      optional: true,
      render: (r) => formatMoney(r.retailValue),
    },
    {
      id: 'status',
      label: 'Stock status',
      render: (r) =>
        r.isOngoing ? (
          <Chip size="small" label="Ongoing" color="info" variant="outlined" />
        ) : (
          <StatusChip status={r.status} />
        ),
    },
  ];

  return (
    <Box>
      <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
        <ReportActions
          filename="inventory-report"
          title="Export inventory report"
          rows={viewRows}
          columns={[
            { header: 'Product', value: (r) => r.name },
            { header: 'SKU', value: (r) => r.sku },
            { header: 'Category', value: (r) => r.category },
            { header: 'Type', value: (r) => (r.isOngoing ? 'Ongoing' : 'Stock') },
            { header: 'On hand', value: (r) => r.stock },
            { header: 'Available', value: (r) => r.available },
            { header: 'Units sold', value: (r) => r.sold },
            { header: 'Cost value', value: (r) => r.costValue },
            { header: 'Retail value', value: (r) => r.retailValue },
          ]}
        />
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 2,
          mb: 2,
        }}
      >
        {[
          { label: totals.unitsLabel, value: formatNumber(totals.units) },
          { label: 'Ongoing items', value: formatNumber(totals.ongoingCount) },
          { label: 'Stock at cost', value: formatMoney(totals.cost) },
          { label: 'Stock at retail', value: formatMoney(totals.retail) },
        ].map((card) => (
          <Card key={card.label} sx={{ borderRadius: 2 }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" noWrap>
                {card.label}
              </Typography>
              <Typography variant="h3" noWrap>
                {card.value}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Paper variant="outlined" sx={{ mb: 2, borderRadius: 2 }}>
        <Tabs
          value={view}
          onChange={(_, value: InventoryView) => setView(value)}
          variant="scrollable"
          allowScrollButtonsMobile
          sx={{ px: 1 }}
        >
          {INV_VIEWS.map((option) => (
            <Tab key={option.value} value={option.value} label={option.label} />
          ))}
        </Tabs>
      </Paper>

      <DataTable
        columns={columns}
        rows={viewRows}
        getRowId={(row) => row.id}
        loading={data.loading}
        error={data.error}
        onRetry={data.reload}
        rowLabel="products"
        initialSort={{ columnId: 'sold', direction: 'desc' }}
        emptyTitle="Nothing to report"
        emptyDescription="No products match this view right now."
      />
    </Box>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Purchases tab                                 */
/* -------------------------------------------------------------------------- */

interface PurchaseRow {
  label: string;
  orders: number;
  total: number;
  paid: number;
  due: number;
}

function PurchasesReportTab() {
  const [from, setFrom] = useState(daysAgoInput(89));
  const [to, setTo] = useState(todayInput());

  const data = useAsync(() => fetchList<any>('/purchases'), []);

  const rows = useMemo<PurchaseRow[]>(() => {
    const map = new Map<string, PurchaseRow>();
    for (const p of data.data ?? []) {
      const day = p.date || dayOf(p.createdAt ?? p.created_at);
      if (day && !inRange(day, from, to)) continue;
      const label = p.supplierName || p.supplier_name || 'Unnamed supplier';
      if (!map.has(label)) {
        map.set(label, { label, orders: 0, total: 0, paid: 0, due: 0 });
      }
      const g = map.get(label)!;
      g.orders += 1;
      g.total += pnum(p.total);
      g.paid += pnum(p.paid);
      g.due += pnum(p.due);
    }
    return Array.from(map.values());
  }, [data.data, from, to]);

  const totals = useMemo(
    () => ({
      total: rows.reduce((s, r) => s + r.total, 0),
      paid: rows.reduce((s, r) => s + r.paid, 0),
      due: rows.reduce((s, r) => s + r.due, 0),
      orders: rows.reduce((s, r) => s + r.orders, 0),
    }),
    [rows]
  );

  const columns: DataTableColumn<PurchaseRow>[] = [
    { id: 'label', label: 'Supplier', sortValue: (r) => r.label, render: (r) => r.label },
    {
      id: 'orders',
      label: 'Orders',
      align: 'right',
      sortValue: (r) => r.orders,
      render: (r) => formatNumber(r.orders),
    },
    {
      id: 'total',
      label: 'Total purchased',
      align: 'right',
      sortValue: (r) => r.total,
      render: (r) => (
        <Typography variant="body2" fontWeight={700}>
          {formatMoney(r.total)}
        </Typography>
      ),
    },
    {
      id: 'paid',
      label: 'Paid',
      align: 'right',
      sortValue: (r) => r.paid,
      render: (r) => formatMoney(r.paid),
    },
    {
      id: 'due',
      label: 'Outstanding',
      align: 'right',
      sortValue: (r) => r.due,
      render: (r) => (
        <Typography
          variant="body2"
          fontWeight={700}
          color={r.due > 0 ? 'warning.main' : 'text.secondary'}
        >
          {formatMoney(r.due)}
        </Typography>
      ),
    },
  ];

  return (
    <Box>
      <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
        <ReportActions
          filename="purchase-report"
          title="Export purchase report"
          rows={rows}
          withDateRange
          defaultFrom={from}
          defaultTo={to}
          columns={[
            { header: 'Supplier', value: (r) => r.label },
            { header: 'Orders', value: (r) => r.orders },
            { header: 'Total', value: (r) => r.total },
            { header: 'Paid', value: (r) => r.paid },
            { header: 'Outstanding', value: (r) => r.due },
          ]}
        />
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' },
          gap: 2,
          mb: 2,
        }}
      >
        {[
          { label: 'Orders', value: formatNumber(totals.orders) },
          { label: 'Total purchased', value: formatMoney(totals.total) },
          { label: 'Paid', value: formatMoney(totals.paid) },
          { label: 'Outstanding', value: formatMoney(totals.due) },
        ].map((card) => (
          <Card key={card.label} sx={{ borderRadius: 2 }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" noWrap>
                {card.label}
              </Typography>
              <Typography variant="h3" noWrap>
                {card.value}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => row.label}
        loading={data.loading}
        error={data.error}
        onRetry={data.reload}
        rowLabel="suppliers"
        initialSort={{ columnId: 'total', direction: 'desc' }}
        emptyTitle="No purchases in this range"
        emptyDescription="Widen the date range to see supplier activity."
        toolbar={
          <>
            <TextField
              type="date"
              label="From"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              type="date"
              label="To"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </>
        }
      />
    </Box>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Profit tab                                  */
/* -------------------------------------------------------------------------- */

interface ProfitRow {
  label: string;
  revenue: number;
  cost: number;
  expenses: number;
  grossProfit: number;
  netProfit: number;
}

function ProfitReportTab() {
  const [from, setFrom] = useState(daysAgoInput(29));
  const [to, setTo] = useState(todayInput());

  const data = useAsync(async () => {
    const [products, sales, expenses] = await Promise.all([
      catalogService.listProducts({}),
      fetchList<any>('/sales'),
      fetchList<any>('/expenses'),
    ]);
    return { products: (products ?? []) as any[], sales, expenses };
  }, []);

  const products = data.data?.products ?? [];
  const sales = data.data?.sales ?? [];
  const expenses = data.data?.expenses ?? [];

  const rows = useMemo<ProfitRow[]>(() => {
    const productById = new Map<string, any>();
    const productBySku = new Map<string, any>();
    for (const p of products) {
      productById.set(String(p.id), p);
      if (p.sku) productBySku.set(String(p.sku), p);
    }

    const map = new Map<string, ProfitRow>();
    const ensure = (day: string) => {
      if (!map.has(day)) {
        map.set(day, { label: day, revenue: 0, cost: 0, expenses: 0, grossProfit: 0, netProfit: 0 });
      }
      return map.get(day)!;
    };

    for (const sale of sales) {
      const status = String(sale.status || '').toLowerCase();
      if (status === 'cancelled') continue;
      const day = dayOf(sale.createdAt ?? sale.created_at);
      if (!inRange(day, from, to)) continue;
      const row = ensure(day);
      const net =
        pnum(sale.subtotal) > 0
          ? pnum(sale.subtotal) - pnum(sale.discount)
          : pnum(sale.total) - pnum(sale.tax);
      row.revenue += net;

      const lines: any[] = sale.lines || [];
      for (const line of lines) {
        let p = line.productId ? productById.get(String(line.productId)) : undefined;
        if (!p && line.sku) p = productBySku.get(String(line.sku));
        const unitCost = p ? getCost(p) : 0;
        row.cost += unitCost * pnum(line.quantity);
      }
    }

    for (const e of expenses) {
      const day = e.date || dayOf(e.createdAt ?? e.created_at);
      if (!inRange(day, from, to)) continue;
      const row = ensure(day);
      row.expenses += pnum(e.amount);
    }

    const list = Array.from(map.values());
    for (const r of list) {
      r.grossProfit = r.revenue - r.cost;
      r.netProfit = r.grossProfit - r.expenses;
    }
    return list;
  }, [products, sales, expenses, from, to]);

  const totals = useMemo(
    () => ({
      revenue: rows.reduce((s, r) => s + r.revenue, 0),
      cost: rows.reduce((s, r) => s + r.cost, 0),
      expenses: rows.reduce((s, r) => s + r.expenses, 0),
      gross: rows.reduce((s, r) => s + r.grossProfit, 0),
      net: rows.reduce((s, r) => s + r.netProfit, 0),
    }),
    [rows]
  );

  const chartData = useMemo(
    () => [...rows].sort((a, b) => (a.label < b.label ? -1 : 1)),
    [rows]
  );

  const columns: DataTableColumn<ProfitRow>[] = [
    { id: 'label', label: 'Date', sortValue: (r) => r.label, render: (r) => r.label },
    {
      id: 'revenue',
      label: 'Revenue',
      align: 'right',
      sortValue: (r) => r.revenue,
      render: (r) => formatMoney(r.revenue),
    },
    {
      id: 'cost',
      label: 'Cost of goods',
      align: 'right',
      sortValue: (r) => r.cost,
      render: (r) => formatMoney(r.cost),
    },
    {
      id: 'gross',
      label: 'Gross profit',
      align: 'right',
      sortValue: (r) => r.grossProfit,
      render: (r) => formatMoney(r.grossProfit),
    },
    {
      id: 'expenses',
      label: 'Expenses',
      align: 'right',
      sortValue: (r) => r.expenses,
      render: (r) => formatMoney(r.expenses),
    },
    {
      id: 'net',
      label: 'Net profit',
      align: 'right',
      sortValue: (r) => r.netProfit,
      render: (r) => (
        <Typography
          variant="body2"
          fontWeight={700}
          color={r.netProfit >= 0 ? 'success.main' : 'error.main'}
        >
          {formatMoney(r.netProfit)}
        </Typography>
      ),
    },
    {
      id: 'margin',
      label: 'Net margin',
      align: 'right',
      optional: true,
      render: (r) =>
        `${r.revenue ? ((r.netProfit / r.revenue) * 100).toFixed(1) : '0.0'}%`,
    },
  ];

  return (
    <Box>
      <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
        <ReportActions
          filename="profit-report"
          title="Export profit & loss"
          rows={rows}
          withDateRange
          defaultFrom={from}
          defaultTo={to}
          columns={[
            { header: 'Date', value: (r) => r.label },
            { header: 'Revenue', value: (r) => r.revenue },
            { header: 'Cost of goods', value: (r) => r.cost },
            { header: 'Gross profit', value: (r) => r.grossProfit },
            { header: 'Expenses', value: (r) => r.expenses },
            { header: 'Net profit', value: (r) => r.netProfit },
          ]}
        />
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(5, 1fr)' },
          gap: 2,
          mb: 2,
        }}
      >
        {[
          { label: 'Revenue', value: formatMoney(totals.revenue) },
          { label: 'Cost of goods', value: formatMoney(totals.cost) },
          { label: 'Gross profit', value: formatMoney(totals.gross) },
          { label: 'Expenses', value: formatMoney(totals.expenses) },
          { label: 'Net profit', value: formatMoney(totals.net) },
        ].map((card) => (
          <Card key={card.label} sx={{ borderRadius: 2 }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary" noWrap>
                {card.label}
              </Typography>
              <Typography variant="h3" noWrap>
                {card.value}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <SectionCard
        title="Trend"
        subheader="Revenue, gross profit and net profit over the range"
        sx={{ mb: 2 }}
      >
        <Box sx={{ height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
              <YAxis
                tick={{ fontSize: 11 }}
                tickFormatter={(value) => formatNumber(Number(value))}
                width={70}
              />
              <ChartTooltip formatter={(value: number) => formatMoney(value)} />
              <Legend />
              <Line
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="#0f766e"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="grossProfit"
                name="Gross profit"
                stroke="#2563eb"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="netProfit"
                name="Net profit"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </Box>
      </SectionCard>

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => row.label}
        loading={data.loading}
        error={data.error}
        onRetry={data.reload}
        rowLabel="days"
        initialSort={{ columnId: 'label', direction: 'desc' }}
        emptyTitle="No activity in this range"
        emptyDescription="Widen the date range to see profit and loss."
        toolbar={
          <>
            <TextField
              type="date"
              label="From"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              type="date"
              label="To"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </>
        }
      />
    </Box>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Tax tab                                   */
/* -------------------------------------------------------------------------- */

interface TaxRow {
  rate: number;
  taxableAmount: number;
  taxCollected: number;
  invoices: number;
}

function TaxReportTab() {
  const [from, setFrom] = useState(daysAgoInput(29));
  const [to, setTo] = useState(todayInput());

  const data = useAsync(() => fetchList<any>('/sales'), []);

  const rows = useMemo<TaxRow[]>(() => {
    const map = new Map<number, TaxRow>();
    for (const sale of data.data ?? []) {
      const status = String(sale.status || '').toLowerCase();
      if (status === 'cancelled') continue;
      const day = dayOf(sale.createdAt ?? sale.created_at);
      if (!inRange(day, from, to)) continue;

      for (const line of sale.lines || []) {
        const rate = pnum(line.taxRate);
        const tax = pnum(line.taxAmount);
        if (rate <= 0 && tax <= 0) continue;
        const net =
          pnum(line.unitPrice) * pnum(line.quantity) - pnum(line.discount);
        if (!map.has(rate)) {
          map.set(rate, { rate, taxableAmount: 0, taxCollected: 0, invoices: 0 });
        }
        const row = map.get(rate)!;
        row.taxableAmount += net;
        row.taxCollected += tax;
        row.invoices += 1;
      }
    }
    return Array.from(map.values()).sort((a, b) => a.rate - b.rate);
  }, [data.data, from, to]);

  const totals = useMemo(
    () => ({
      taxable: rows.reduce((s, r) => s + r.taxableAmount, 0),
      collected: rows.reduce((s, r) => s + r.taxCollected, 0),
      lines: rows.reduce((s, r) => s + r.invoices, 0),
    }),
    [rows]
  );

  const columns: DataTableColumn<TaxRow>[] = [
    { id: 'rate', label: 'Tax rate', sortValue: (r) => r.rate, render: (r) => `${r.rate}%` },
    {
      id: 'invoices',
      label: 'Taxed lines',
      align: 'right',
      sortValue: (r) => r.invoices,
      render: (r) => formatNumber(r.invoices),
    },
    {
      id: 'taxable',
      label: 'Taxable amount',
      align: 'right',
      sortValue: (r) => r.taxableAmount,
      render: (r) => formatMoney(r.taxableAmount),
    },
    {
      id: 'collected',
      label: 'Tax collected',
      align: 'right',
      sortValue: (r) => r.taxCollected,
      render: (r) => (
        <Typography variant="body2" fontWeight={700}>
          {formatMoney(r.taxCollected)}
        </Typography>
      ),
    },
  ];

  return (
    <Box>
      <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
        <ReportActions
          filename="tax-report"
          title="Export tax report"
          rows={rows}
          withDateRange
          defaultFrom={from}
          defaultTo={to}
          columns={[
            { header: 'Rate', value: (r) => `${r.rate}%` },
            { header: 'Taxed lines', value: (r) => r.invoices },
            { header: 'Taxable amount', value: (r) => r.taxableAmount },
            { header: 'Tax collected', value: (r) => r.taxCollected },
          ]}
        />
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
          gap: 2,
          mb: 2,
        }}
      >
        {[
          { label: 'Taxable amount', value: formatMoney(totals.taxable) },
          { label: 'Tax collected', value: formatMoney(totals.collected) },
          { label: 'Taxed lines', value: formatNumber(totals.lines) },
        ].map((card) => (
          <Card key={card.label} sx={{ borderRadius: 2 }}>
            <CardContent>
              <Typography variant="caption" color="text.secondary">
                {card.label}
              </Typography>
              <Typography variant="h3">{card.value}</Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(row) => String(row.rate)}
        loading={data.loading}
        error={data.error}
        onRetry={data.reload}
        rowLabel="rates"
        initialSort={{ columnId: 'collected', direction: 'desc' }}
        emptyTitle="No taxable sales in this range"
        emptyDescription="Widen the date range to see tax collected."
        toolbar={
          <>
            <TextField
              type="date"
              label="From"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              type="date"
              label="To"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </>
        }
      />
    </Box>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Main page                                   */
/* -------------------------------------------------------------------------- */

export function ReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') as ReportsTab | null;
  const activeTab: ReportsTab =
    rawTab === 'inventory' || rawTab === 'purchases' || rawTab === 'profit' || rawTab === 'tax'
      ? rawTab
      : 'sales';

  const setTab = (tab: ReportsTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'sales') next.delete('tab');
    else next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  return (
    <Box>
      <PageHeader
        title="Reports & Analysis"
        description="Sales, inventory, purchases, profit and tax reports in one place."
        crumbs={[{ label: 'Live POS' }, { label: 'Reports & Analysis' }]}
      />

      <Paper variant="outlined" sx={{ mb: 2, borderRadius: 2 }}>
        <Tabs
          value={activeTab}
          onChange={(_, value) => setTab(value as ReportsTab)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ px: 1 }}
        >
          <Tab value="sales" label="Sales" />
          <Tab value="inventory" label="Inventory" />
          <Tab value="purchases" label="Purchases" />
          <Tab value="profit" label="Profit & Loss" />
          <Tab value="tax" label="Tax" />
        </Tabs>
      </Paper>

      {activeTab === 'sales' && <SalesReportTab />}
      {activeTab === 'inventory' && <InventoryReportTab />}
      {activeTab === 'purchases' && <PurchasesReportTab />}
      {activeTab === 'profit' && <ProfitReportTab />}
      {activeTab === 'tax' && <TaxReportTab />}
    </Box>
  );
}