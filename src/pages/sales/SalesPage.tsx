import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { DataTable, type DataTableColumn } from '../../components/tables/DataTable';
import { StatusChip } from '../../components/common/StatusChip';
import { useAsync } from '../../hooks/useAsync';
import { salesService } from '../../services/salesService';
import { formatMoney } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';
import type { Sale } from '../../types/domain';

export function SalesPage() {
  const [search, setSearch] = useState('');
  const sales = useAsync(() => salesService.listSales({ search }), [search]);

  const rows = useMemo(() => sales.data ?? [], [sales.data]);
  
  const totals = useMemo(
    () => ({
      revenue: rows.filter((r) => r.status !== 'cancelled').reduce((s, r) => s + r.total, 0),
      due: rows.reduce((s, r) => s + r.due, 0),
    }),
    [rows]
  );

  const columns: DataTableColumn<Sale>[] = [
    { 
      id: 'invoice', 
      label: 'Invoice', 
      render: (r) => <Typography variant="body2" fontWeight={700} color="primary.main">{r.invoiceNo}</Typography> 
    },
    { 
      id: 'customer', 
      label: 'Customer', 
      render: (r) => r.customerName 
    },
    { 
      id: 'items', 
      label: 'Products & Qty', 
      render: (r) => (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, py: 0.5 }}>
          {r.lines?.map((line, idx) => (
            <Typography key={idx} variant="body2" sx={{ fontSize: '0.8125rem' }}>
              <strong>{line.quantity}x</strong> {line.name}
            </Typography>
          ))}
        </Box>
      )
    },
    { 
      id: 'payment', 
      label: 'Payment', 
      render: (r) => r.payments.map((p) => p.method.toUpperCase()).join(' + ') 
    },
    { 
      id: 'total', 
      label: 'Total', 
      align: 'right', 
      render: (r) => <Typography variant="body2" fontWeight={600}>{formatMoney(r.total)}</Typography> 
    },
    { 
      id: 'due', 
      label: 'Due', 
      align: 'right', 
      render: (r) => r.due > 0 ? <Typography variant="body2" color="warning.main">{formatMoney(r.due)}</Typography> : '—' 
    },
    { 
      id: 'status', 
      label: 'Status', 
      render: (r) => <StatusChip status={r.status} /> 
    },
    { 
      id: 'date', 
      label: 'Date', 
      render: (r) => formatDateTime(r.createdAt) 
    },
  ];

  return (
    <Box>
      <PageHeader
        title="Sales"
        description="All completed transactions."
        actions={<Button component={RouterLink} to="/pos" variant="contained">New sale</Button>}
      />

      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, mb: 3 }}>
        <Box sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 2 }}>
          <Typography variant="caption" color="text.secondary">Total Revenue</Typography>
          <Typography variant="h3" color="success.main">{formatMoney(totals.revenue)}</Typography>
        </Box>
        <Box sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 2 }}>
          <Typography variant="caption" color="text.secondary">Outstanding Balance</Typography>
          <Typography variant="h3" color="warning.main">{formatMoney(totals.due)}</Typography>
        </Box>
      </Box>

      <DataTable
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        loading={sales.loading}
        error={sales.error}
        onRetry={sales.reload}
        rowLabel="sales"
        search={{ value: search, onChange: setSearch, placeholder: 'Search invoice or customer...' }}
        emptyTitle="No sales found"
        emptyDescription="Completed sales will appear here."
      />
    </Box>
  );
}