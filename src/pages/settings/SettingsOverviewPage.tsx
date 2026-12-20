import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import PointOfSaleOutlinedIcon from '@mui/icons-material/PointOfSaleOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import PercentOutlinedIcon from '@mui/icons-material/PercentOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import BackupOutlinedIcon from '@mui/icons-material/BackupOutlined';
import { PageHeader } from '../../components/common/PageHeader';
import { RequirePermission } from '../../components/layout/RequirePermission';
import { BusinessSettingsPage } from './BusinessSettingsPage';
import { POSCountersPage } from './POSCountersPage';
import { PosSettingsPage } from './PosSettingsPage';
import { ReceiptDesignerPage } from './ReceiptDesignerPage';
import { PaymentSettingsPage } from './PaymentSettingsPage';
import { PrinterSettingsPage } from './PrinterSettingsPage';
import { BackupSettingsPage } from './BackupSettingsPage';
import { RolesSettingsPage } from './RolesSettingsPage';

type SettingsTab =
  | 'overview'
  | 'business'
  | 'counters'
  | 'pos'
  | 'receipt'
  | 'payments'
  | 'printer'
  | 'backup'
  | 'roles';

const SECTIONS = [
  { to: '/settings/business?tab=business', icon: StorefrontOutlinedIcon, title: 'Business profile', description: 'Name, address and contact details.' },
  { to: '/settings/business?tab=pos', icon: PointOfSaleOutlinedIcon, title: 'Point of sale', description: 'Default customer, grid size, invoice numbering and shortcuts.' },
  { to: '/settings/business?tab=receipt', icon: ReceiptLongOutlinedIcon, title: 'Receipt designer', description: 'Paper size, header, footer, terms and what appears on the slip.' },
  { to: '/tax-service', icon: PercentOutlinedIcon, title: 'Tax rates', description: 'Rates by category and whether prices include tax.' },
  { to: '/settings/business?tab=payments', icon: PaymentsOutlinedIcon, title: 'Payment methods', description: 'Which methods cashiers can accept at the till.' },
  { to: '/employees', icon: GroupsOutlinedIcon, title: 'Users', description: 'Team accounts, roles and access.' },
  { to: '/settings/business?tab=roles', icon: SecurityOutlinedIcon, title: 'Roles & permissions', description: 'What each role can view and do across every module.' },
  { to: '/settings/business?tab=printer', icon: PrintOutlinedIcon, title: 'Printers', description: 'Receipt, report and barcode printers with copy counts.' },
  { to: '/settings/business?tab=backup', icon: BackupOutlinedIcon, title: 'Backup', description: 'Snapshot the system and review recent backups.' },
];

function OverviewTab() {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }, gap: 2 }}>
      {SECTIONS.map((section) => {
        const Icon = section.icon;
        return (
          <Card key={section.to}>
            <CardActionArea component={RouterLink} to={section.to} sx={{ height: '100%' }}>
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
                      flexShrink: 0,
                    }}
                  >
                    <Icon fontSize="small" color="primary" />
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="subtitle1">{section.title}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {section.description}
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </CardActionArea>
          </Card>
        );
      })}
    </Box>
  );
}

export function SettingsOverviewPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: SettingsTab =
    rawTab === 'business' ||
    rawTab === 'counters' ||
    rawTab === 'pos' ||
    rawTab === 'receipt' ||
    rawTab === 'payments' ||
    rawTab === 'printer' ||
    rawTab === 'backup' ||
    rawTab === 'roles'
      ? rawTab
      : 'overview';

  const setTab = (tab: SettingsTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'overview') next.delete('tab');
    else next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  return (
    <Box>
      <PageHeader
        title="Business Settings"
        description="Everything that shapes how the till, documents and permissions behave."
        crumbs={[{ label: 'Admin' }, { label: 'Business Settings' }]}
      />

      <Paper variant="outlined" sx={{ mb: 2, borderRadius: 2 }}>
        <Tabs
          value={activeTab}
          onChange={(_, value) => setTab(value as SettingsTab)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ px: 1 }}
        >
          <Tab value="overview" label="Overview" />
          <Tab value="business" label="Business" />
          <Tab value="counters" label="POS Counters" />
          <Tab value="pos" label="POS" />
          <Tab value="receipt" label="Receipt designer" />
          <Tab value="payments" label="Payment methods" />
          <Tab value="printer" label="Printers" />
          <Tab value="backup" label="Backup & data" />
          <Tab value="roles" label="Roles & Permissions" />
        </Tabs>
      </Paper>

      {activeTab === 'overview' && <OverviewTab />}
      {activeTab === 'business' && (
        <RequirePermission module="settings" action="edit">
          <BusinessSettingsPage inTab />
        </RequirePermission>
      )}
      {activeTab === 'counters' && <POSCountersPage inTab />}
      {activeTab === 'pos' && (
        <RequirePermission module="settings" action="edit">
          <PosSettingsPage inTab />
        </RequirePermission>
      )}
      {activeTab === 'receipt' && (
        <RequirePermission module="settings" action="edit">
          <ReceiptDesignerPage inTab />
        </RequirePermission>
      )}
      {activeTab === 'payments' && (
        <RequirePermission module="settings" action="edit">
          <PaymentSettingsPage inTab />
        </RequirePermission>
      )}
      {activeTab === 'printer' && (
        <RequirePermission module="settings" action="edit">
          <PrinterSettingsPage inTab />
        </RequirePermission>
      )}
      {activeTab === 'backup' && (
        <RequirePermission module="settings" action="edit">
          <BackupSettingsPage inTab />
        </RequirePermission>
      )}
      {activeTab === 'roles' && (
        <RequirePermission module="settings" action="edit">
          <RolesSettingsPage inTab />
        </RequirePermission>
      )}
    </Box>
  );
}