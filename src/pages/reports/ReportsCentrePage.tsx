import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import TrendingUpOutlinedIcon from '@mui/icons-material/TrendingUpOutlined';
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined';
import { Link as RouterLink } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';

const REPORTS = [
{
  to: '/reports/sales',
  icon: ReceiptLongOutlinedIcon,
  title: 'Sales report',
  description: 'Revenue by day, cashier, product, category, customer or payment method.'
},
{
  to: '/reports/inventory',
  icon: Inventory2OutlinedIcon,
  title: 'Inventory report',
  description: 'Stock on hand, low and out-of-stock items, valuation, fast and slow movers.'
},
{
  to: '/reports/purchases',
  icon: LocalShippingOutlinedIcon,
  title: 'Purchase report',
  description: 'Spend by supplier with amounts paid and still outstanding.'
},
{
  to: '/reports/profit',
  icon: TrendingUpOutlinedIcon,
  title: 'Profit & loss',
  description: 'Revenue against cost of goods and expenses, with gross and net profit.'
},
{
  to: '/reports/tax',
  icon: AccountBalanceOutlinedIcon,
  title: 'Tax report',
  description: 'Taxable amounts and tax collected per rate for filing.'
}];


export function ReportsCentrePage() {
  return (
    <>
      <PageHeader
        title="Reports"
        description="Every report reads from the same figures as the dashboard, so totals always reconcile."
        crumbs={[{ label: 'Reports' }]} />
      
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }, gap: 2 }}>
        {REPORTS.map((report) => {
          const Icon = report.icon;
          return (
            <Card key={report.to}>
              <CardActionArea component={RouterLink} to={report.to} sx={{ height: '100%' }}>
                <CardContent>
                  <Stack direction="row" spacing={1.5} alignItems="flex-start">
                    <Box
                      sx={{
                        width: 40,
                        height: 40,
                        borderRadius: 2,
                        display: 'grid',
                        placeItems: 'center',
                        bgcolor: 'action.hover',
                        flexShrink: 0
                      }}>
                      
                      <Icon fontSize="small" color="primary" />
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle1">{report.title}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {report.description}
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </CardActionArea>
            </Card>);

        })}
      </Box>
    </>);

}