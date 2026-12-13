import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { SectionCard } from '../../components/common/SectionCard';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { StatusChip } from '../../components/common/StatusChip';
import { useRegister } from '../../contexts/RegisterContext';
import { expectedCash } from '../../data/registers';
import { formatMoney } from '../../utils/currency';
import { formatDateTime } from '../../utils/datetime';

export function RegisterCurrentPage() {
  const { session, loading, error, reload } = useRegister();

  if (loading) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', flex: 1, minHeight: 240 }}>
        <CircularProgress size={26} />
      </Box>);

  }

  if (error) return <ErrorState message={error} onRetry={reload} />;

  if (!session) {
    return (
      <>
        <PageHeader
          title="Cash register"
          description="Open a register to start taking payments at the till."
          crumbs={[{ label: 'Cash register' }]}
          actions={
          <Button component={RouterLink} to="/register/history" variant="outlined" color="inherit">
              Session history
            </Button>
          } />
        
        <EmptyState
          title="No register is open"
          description="Opening a register records the starting float so the end-of-day count can be reconciled."
          action={
          <Button component={RouterLink} to="/register/open" variant="contained">
              Open register
            </Button>
          } />
        
      </>);

  }

  const expected = expectedCash(session);

  const rows: {label: string;value: number;sign?: 'plus' | 'minus';}[] = [
  { label: 'Opening float', value: session.openingCash },
  { label: 'Cash sales', value: session.cashSales, sign: 'plus' },
  { label: 'Cash refunds', value: session.cashRefunds, sign: 'minus' },
  { label: 'Cash expenses', value: session.expenses, sign: 'minus' }];


  return (
    <>
      <PageHeader
        title="Cash register"
        description={`${session.registerName} · opened by ${session.cashierName}`}
        crumbs={[{ label: 'Cash register' }]}
        actions={
        <>
            <Button component={RouterLink} to="/register/history" variant="outlined" color="inherit">
              Session history
            </Button>
            <Button component={RouterLink} to="/register/close" variant="contained">
              Close register
            </Button>
          </>
        } />
      

      <Alert severity="info" sx={{ mb: 2 }}>
        This session opened {formatDateTime(session.openedAt)}. Every cash sale, refund and cash expense taken since then is
        included in the expected total below.
      </Alert>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        <SectionCard title="Expected cash in drawer" subheader="What the drawer should hold right now">
          <Stack spacing={1}>
            {rows.map((row) =>
            <Stack key={row.label} direction="row" justifyContent="space-between" spacing={2}>
                <Typography variant="body2" color="text.secondary">
                  {row.label}
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {row.sign === 'minus' ? '− ' : row.sign === 'plus' ? '+ ' : ''}
                  {formatMoney(row.value)}
                </Typography>
              </Stack>
            )}
            <Divider />
            <Stack direction="row" justifyContent="space-between" alignItems="baseline">
              <Typography variant="subtitle1">Expected total</Typography>
              <Typography variant="h2">{formatMoney(expected)}</Typography>
            </Stack>
          </Stack>
        </SectionCard>

        <SectionCard title="Session details">
          <Stack spacing={1.25}>
            {[
            ['Register', session.registerName],
            ['Cashier', session.cashierName],
            ['Opened at', formatDateTime(session.openedAt)],
            ['Card & digital sales', formatMoney(session.cardSales)]].
            map(([label, value]) =>
            <Stack key={label} direction="row" justifyContent="space-between" spacing={2}>
                <Typography variant="body2" color="text.secondary">
                  {label}
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {value}
                </Typography>
              </Stack>
            )}
            <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
              <Typography variant="body2" color="text.secondary">
                Status
              </Typography>
              <StatusChip status={session.status} />
            </Stack>
          </Stack>
        </SectionCard>
      </Box>
    </>);

}