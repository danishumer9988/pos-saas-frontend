import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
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
import { Link as RouterLink } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';

const SECTIONS = [
{ to: '/settings/business', icon: StorefrontOutlinedIcon, title: 'Business profile', description: 'Name, address and contact details.' },
{ to: '/settings/pos', icon: PointOfSaleOutlinedIcon, title: 'Point of sale', description: 'Default customer, grid size, invoice numbering and shortcuts.' },
{ to: '/settings/receipt', icon: ReceiptLongOutlinedIcon, title: 'Receipt designer', description: 'Paper size, header, footer, terms and what appears on the slip.' },
{ to: '/settings/tax', icon: PercentOutlinedIcon, title: 'Tax rates', description: 'Rates by category and whether prices include tax.' },
{ to: '/settings/payments', icon: PaymentsOutlinedIcon, title: 'Payment methods', description: 'Which methods cashiers can accept at the till.' },
{ to: '/employees', icon: GroupsOutlinedIcon, title: 'Users', description: 'Team accounts, roles and access.' },
{ to: '/settings/roles', icon: SecurityOutlinedIcon, title: 'Roles & permissions', description: 'What each role can view and do across every module.' },
{ to: '/settings/printer', icon: PrintOutlinedIcon, title: 'Printers', description: 'Receipt, report and barcode printers with copy counts.' },
{ to: '/settings/backup', icon: BackupOutlinedIcon, title: 'Backup', description: 'Snapshot the system and review recent backups.' }];


export function SettingsOverviewPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        description="Everything that shapes how the till, documents and permissions behave."
        crumbs={[{ label: 'Settings' }]} />
      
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
                        flexShrink: 0
                      }}>
                      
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
            </Card>);

        })}
      </Box>
    </>);

}