import { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { EmptyState } from '../../components/common/EmptyState';
import { ConfirmDialog } from '../../components/modals/ConfirmDialog';
import { salesService } from '../../services/salesService';
import { toUserMessage } from '../../services/transport';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { formatMoney, round2 } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';
import type { RefundMethod, ReturnLine, ReturnReason, Sale } from '../../types/domain';

const REASONS: {value: ReturnReason;label: string;}[] = [
{ value: 'damaged', label: 'Damaged' },
{ value: 'wrong_item', label: 'Wrong item' },
{ value: 'changed_mind', label: 'Customer changed mind' },
{ value: 'defective', label: 'Defective' },
{ value: 'other', label: 'Other' }];


export function NewReturnPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [sale, setSale] = useState<Sale | null>(null);
  const [lines, setLines] = useState<ReturnLine[]>([]);
  const [refundMethod, setRefundMethod] = useState<RefundMethod>('cash');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!sale) {
      setLines([]);
      return;
    }
    setLines(
      sale.lines.map((line) => ({
        productId: line.productId,
        name: line.name,
        sku: line.sku,
        purchasedQty: line.quantity,
        returnQty: 0,
        unitPrice: line.unitPrice,
        refund: 0,
        reason: 'damaged' as ReturnReason
      }))
    );
  }, [sale]);

  const lookup = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setError(null);
    try {
      const found = await salesService.getSale(query.trim());
      setSale(found);
    } catch (err) {
      setSale(null);
      setError(toUserMessage(err));
    } finally {
      setSearching(false);
    }
  };

  const updateLine = (index: number, patch: Partial<ReturnLine>) => {
    setLines((current) =>
    current.map((line, i) => {
      if (i !== index) return line;
      const next = { ...line, ...patch };
      const qty = Math.max(0, Math.min(next.returnQty, line.purchasedQty));
      return { ...next, returnQty: qty, refund: round2(qty * line.unitPrice) };
    })
    );
  };

  const refundTotal = round2(lines.reduce((sum, line) => sum + line.refund, 0));

  const submit = async () => {
    if (!sale) return;
    setSaving(true);
    try {
      const record = await salesService.createReturn({
        saleId: sale.id,
        lines,
        refundMethod,
        processedBy: user?.name ?? 'Cashier'
      });
      toast.success('Return completed', `${record.returnNo} refunded ${formatMoney(record.refundTotal)}.`);
      navigate('/sales/returns');
    } catch (err) {
      setError(toUserMessage(err));
      setConfirmOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <PageHeader
        title="New return"
        description="Find the original invoice, choose the quantities coming back and refund the customer."
        crumbs={[{ label: 'Sales', to: '/sales' }, { label: 'Returns', to: '/sales/returns' }, { label: 'New' }]} />
      

      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'flex-start' }}>
          <TextField
            label="Invoice number, customer or scanned code"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => event.key === 'Enter' && lookup()}
            placeholder="INV-000123"
            fullWidth
            autoFocus
            helperText="Scanning an invoice barcode fills this field automatically" />
          
          <Button variant="contained" onClick={lookup} disabled={searching || !query.trim()} sx={{ mt: { sm: 0.5 } }}>
            {searching ? 'Searching…' : 'Find invoice'}
          </Button>
        </Stack>
        {error &&
        <Alert severity="error" sx={{ mt: 1.5 }}>
            {error}
          </Alert>
        }
      </Paper>

      {!sale ?
      <EmptyState
        title="No invoice selected"
        description="Search for an invoice above to begin a return. Returns always reference the original sale." /> :


      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 2, mb: 2 }}>
            {[
          ['Invoice', sale.invoiceNo],
          ['Customer', sale.customerName],
          ['Original date', formatDateTime(sale.createdAt)],
          ['Invoice total', formatMoney(sale.total)]].
          map(([label, value]) =>
          <Box key={label}>
                <Typography variant="caption" color="text.secondary" display="block">
                  {label}
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {value}
                </Typography>
              </Box>
          )}
          </Box>

          <Divider sx={{ mb: 2 }} />

          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Product</TableCell>
                <TableCell align="right">Sold</TableCell>
                <TableCell align="right">Return qty</TableCell>
                <TableCell align="right">Unit price</TableCell>
                <TableCell align="right">Refund</TableCell>
                <TableCell>Reason</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {lines.map((line, index) =>
            <TableRow key={`${line.sku}-${index}`}>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {line.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {line.sku}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">{line.purchasedQty}</TableCell>
                  <TableCell align="right" sx={{ width: 110 }}>
                    <TextField
                  value={line.returnQty}
                  onChange={(event) =>
                  updateLine(index, { returnQty: Number(event.target.value.replace(/[^0-9]/g, '')) || 0 })
                  }
                  inputProps={{ style: { textAlign: 'right' }, 'aria-label': `Return quantity for ${line.name}` }}
                  sx={{ width: 84 }} />
                
                  </TableCell>
                  <TableCell align="right">{formatMoney(line.unitPrice)}</TableCell>
                  <TableCell align="right">
                    <Typography variant="body2" fontWeight={700}>
                      {formatMoney(line.refund)}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ width: 190 }}>
                    <TextField
                  select
                  value={line.reason}
                  onChange={(event) => updateLine(index, { reason: event.target.value as ReturnReason })}
                  disabled={line.returnQty === 0}
                  fullWidth>
                  
                      {REASONS.map((reason) =>
                  <MenuItem key={reason.value} value={reason.value}>
                          {reason.label}
                        </MenuItem>
                  )}
                    </TextField>
                  </TableCell>
                </TableRow>
            )}
            </TableBody>
          </Table>

          <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          alignItems={{ sm: 'center' }}
          justifyContent="space-between"
          sx={{ mt: 3 }}>
          
            <TextField
            select
            label="Refund method"
            value={refundMethod}
            onChange={(event) => setRefundMethod(event.target.value as RefundMethod)}
            sx={{ minWidth: 200 }}>
            
              <MenuItem value="cash">Cash</MenuItem>
              <MenuItem value="card">Card</MenuItem>
              <MenuItem value="store_credit">Store credit</MenuItem>
            </TextField>
            <Stack direction="row" spacing={2} alignItems="center">
              <Box sx={{ textAlign: 'right' }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Refund total
                </Typography>
                <Typography variant="h2">{formatMoney(refundTotal)}</Typography>
              </Box>
              <Button variant="contained" size="large" disabled={refundTotal <= 0} onClick={() => setConfirmOpen(true)}>
                Process return
              </Button>
            </Stack>
          </Stack>
        </Paper>
      }

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm refund"
        description="Stock will be returned to inventory and the refund recorded against this invoice."
        details={[
        { label: 'Invoice', value: sale?.invoiceNo ?? '' },
        { label: 'Refund amount', value: formatMoney(refundTotal) },
        { label: 'Refund method', value: refundMethod.replace('_', ' ') }]
        }
        confirmLabel="Confirm refund"
        tone="financial"
        loading={saving}
        onConfirm={submit}
        onClose={() => setConfirmOpen(false)} />
      
    </Box>);

}