import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import DeleteSweepOutlinedIcon from '@mui/icons-material/DeleteSweepOutlined';
import PercentIcon from '@mui/icons-material/Percent';
import LocalFireDepartmentOutlinedIcon from '@mui/icons-material/LocalFireDepartmentOutlined';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import StorefrontIcon from '@mui/icons-material/Storefront';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import DeliveryDiningIcon from '@mui/icons-material/DeliveryDining';
import TableRestaurantIcon from '@mui/icons-material/TableRestaurant';
import { CartItemRow } from './CartItemRow';
import { CartSummary } from './CartSummary';
import { EmptyState } from '../common/EmptyState';
import { formatMoney } from '../../utils/currency';
import type { CartTotals } from '../../utils/cartMath';
import type { CartItem } from '../../types/pos';
import type { Customer } from '../../types/domain';

type CartItemWithRouting = CartItem & {
  backendId?: string;
  sendToKitchen?: boolean;
};

interface CartPanelProps {
  items: CartItemWithRouting[];
  totals: CartTotals;
  customer: Customer | null;
  note: string;
  orderType: 'dine_in' | 'take_away' | 'delivery';
  allowPriceOverride: boolean;
  onQuantity: (key: string, quantity: number) => void;
  onStep: (key: string, delta: number) => void;
  onPrice: (key: string, price: number) => void;
  onLineDiscount: (key: string, discount: number) => void;
  onToggleSendToKitchen?: (key: string, value: boolean) => void;
  onRemove: (key: string) => void;
  onClear: () => void;
  onOpenCustomer: () => void;
  onOpenDiscount: () => void;
  onSendToKitchen: () => void;
  onPay: () => void;
  onNoteChange: (note: string) => void;
  onOrderTypeChange: (type: 'dine_in' | 'take_away' | 'delivery') => void;
  onTableClick: () => void;
  tableName?: string;
}

export function CartPanel({
  items,
  totals,
  customer,
  note,
  orderType,
  allowPriceOverride,
  onQuantity,
  onStep,
  onPrice,
  onLineDiscount,
  onToggleSendToKitchen,
  onRemove,
  onClear,
  onOpenCustomer,
  onOpenDiscount,
  onSendToKitchen,
  onPay,
  onNoteChange,
  onOrderTypeChange,
  onTableClick,
  tableName,
}: CartPanelProps) {
  const empty = items.length === 0;

  return (
    <Stack sx={{ height: '100%', maxHeight: '100%', bgcolor: 'background.paper', overflow: 'hidden' }}>
      <Box sx={{ p: 1.5, pb: 1, borderBottom: 1, borderColor: 'divider' }}>
        <ToggleButtonGroup
          exclusive
          fullWidth
          size="small"
          value={orderType}
          onChange={(_, val) => val && onOrderTypeChange(val)}
        >
          <ToggleButton value="dine_in">
            <StorefrontIcon fontSize="small" sx={{ mr: 1 }} /> Dine In
          </ToggleButton>
          <ToggleButton value="take_away">
            <ShoppingBagIcon fontSize="small" sx={{ mr: 1 }} /> Takeaway
          </ToggleButton>
          <ToggleButton value="delivery">
            <DeliveryDiningIcon fontSize="small" sx={{ mr: 1 }} /> Delivery
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>

      <Stack direction="row" spacing={1} alignItems="center" sx={{ p: 1.5, pb: 1 }}>
        {orderType === 'dine_in' && (
          <Button
            onClick={onTableClick}
            startIcon={<TableRestaurantIcon fontSize="small" />}
            size="small"
            variant="outlined"
            color={tableName ? 'primary' : 'warning'}
            sx={{ flex: 1, justifyContent: 'flex-start', minWidth: 0 }}
          >
            <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {tableName || 'Select Table'}
            </Box>
          </Button>
        )}

        <Button
          onClick={onOpenCustomer}
          startIcon={<PersonOutlineIcon fontSize="small" />}
          size="small"
          variant="outlined"
          color={customer ? 'primary' : 'inherit'}
          sx={{ flex: 1, justifyContent: 'flex-start', minWidth: 0 }}
        >
          <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {customer ? customer.name : 'Attach Customer'}
          </Box>
        </Button>

        <Tooltip title="Remove all items">
          <span>
            <IconButton size="small" onClick={onClear} disabled={empty}>
              <DeleteSweepOutlinedIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>

      {customer && customer.phone && (
        <Stack direction="row" spacing={0.75} sx={{ px: 1.5, pb: 1, flexWrap: 'wrap' }} useFlexGap>
          <Chip size="small" variant="outlined" label={customer.phone} />
        </Stack>
      )}

      <Divider />

      <Box sx={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
        {empty ? (
          <EmptyState
            icon={<ShoppingCartOutlinedIcon fontSize="small" />}
            title="Order is empty"
            description="Tap a product to add it."
          />
        ) : (
          items.map((item) => (
            <CartItemRow
              key={item.key}
              item={item}
              allowPriceOverride={allowPriceOverride}
              onQuantity={onQuantity}
              onStep={onStep}
              onPrice={onPrice}
              onDiscount={onLineDiscount}
              onRemove={onRemove}
              onToggleSendToKitchen={onToggleSendToKitchen}
            />
          ))
        )}
      </Box>

      <Divider />

      {!empty && (
        <Box sx={{ px: 1.5, pt: 1.5 }}>
          <TextField
            value={note}
            onChange={(event) => onNoteChange(event.target.value)}
            placeholder="Kitchen Note (e.g. No onions)"
            fullWidth
            size="small"
          />
        </Box>
      )}

      <CartSummary totals={totals} />

      <Stack spacing={1} sx={{ p: 1.5 }}>
        <Stack direction="row" spacing={1}>
          <Button
            onClick={onOpenDiscount}
            startIcon={<PercentIcon fontSize="small" />}
            variant="outlined"
            color="inherit"
            fullWidth
            disabled={empty}
          >
            Discount
          </Button>
          <Button
            onClick={onSendToKitchen}
            startIcon={<LocalFireDepartmentOutlinedIcon fontSize="small" />}
            variant="outlined"
            color="warning"
            fullWidth
            disabled={empty}
          >
            Place Order
          </Button>
        </Stack>
        <Button onClick={onPay} variant="contained" size="large" fullWidth disabled={empty}>
          Checkout {formatMoney(totals.total)}
        </Button>
      </Stack>
    </Stack>
  );
}