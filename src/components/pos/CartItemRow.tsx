import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import InputBase from '@mui/material/InputBase';
import Popover from '@mui/material/Popover';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import LocalFireDepartmentOutlinedIcon from '@mui/icons-material/LocalFireDepartmentOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import { computeLine } from '../../utils/cartMath';
import { formatMoney } from '../../utils/currency';
import type { CartItem } from '../../types/pos';

type CartItemWithRouting = CartItem & {
  backendId?: string;
  sendToKitchen?: boolean;
};

interface CartItemRowProps {
  item: CartItemWithRouting;
  allowPriceOverride: boolean;
  onQuantity: (key: string, quantity: number) => void;
  onStep: (key: string, delta: number) => void;
  onPrice: (key: string, price: number) => void;
  onDiscount: (key: string, discount: number) => void;
  onRemove: (key: string) => void;
  onToggleSendToKitchen?: (key: string, value: boolean) => void;
}

export function CartItemRow({
  item,
  allowPriceOverride,
  onQuantity,
  onStep,
  onPrice,
  onDiscount,
  onRemove,
  onToggleSendToKitchen,
}: CartItemRowProps) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [priceDraft, setPriceDraft] = useState(String(item.unitPrice));
  const [discountDraft, setDiscountDraft] = useState(String(item.discount));
  const isDeal = Boolean(item.dealId);
  const isSent = Boolean(item.backendId);
  const sendToKitchen = item.sendToKitchen !== false;

  const totals = computeLine({
    unitPrice: item.unitPrice,
    quantity: item.quantity,
    discount: item.discount,
    taxRate: item.taxRate,
    taxInclusive: item.taxInclusive,
  });

  const openEditor = (event: React.MouseEvent<HTMLElement>) => {
    setPriceDraft(String(item.unitPrice));
    setDiscountDraft(String(item.discount));
    setAnchor(event.currentTarget);
  };

  const apply = () => {
    const price = Number(priceDraft);
    const discount = Number(discountDraft);
    if (allowPriceOverride && Number.isFinite(price) && price !== item.unitPrice) onPrice(item.key, price);
    if (Number.isFinite(discount) && discount !== item.discount) onDiscount(item.key, discount);
    setAnchor(null);
  };

  return (
    <Box sx={{ px: 1.5, py: 1.25, borderBottom: 1, borderColor: 'divider' }}>
      <Stack direction="row" spacing={1} alignItems="flex-start">
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" alignItems="center" spacing={0.5} flexWrap="wrap" useFlexGap>
            {isDeal && (
              <Chip
                size="small"
                label="DEAL"
                color="secondary"
                sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700 }}
              />
            )}
            <Typography variant="body2" fontWeight={600} noWrap title={item.name}>
              {item.name}
            </Typography>
            {!isSent && onToggleSendToKitchen && (
              <Tooltip
                title={
                  sendToKitchen
                    ? 'Will go to Kitchen. Click to mark Direct / Counter.'
                    : 'Direct / Counter item (no kitchen ticket). Click to send to Kitchen.'
                }
              >
                <Chip
                  size="small"
                  clickable
                  onClick={() => onToggleSendToKitchen(item.key, !sendToKitchen)}
                  icon={
                    sendToKitchen ? (
                      <LocalFireDepartmentOutlinedIcon fontSize="small" />
                    ) : (
                      <StorefrontOutlinedIcon fontSize="small" />
                    )
                  }
                  label={sendToKitchen ? 'Kitchen' : 'Direct'}
                  color={sendToKitchen ? 'warning' : 'info'}
                  variant={sendToKitchen ? 'filled' : 'outlined'}
                  sx={{ height: 20, fontSize: '0.6875rem', fontWeight: 700 }}
                />
              </Tooltip>
            )}
            {isSent && (
              <Chip
                size="small"
                label={sendToKitchen ? 'Kitchen' : 'Direct'}
                color={sendToKitchen ? 'warning' : 'info'}
                variant="outlined"
                sx={{ height: 20, fontSize: '0.6875rem', fontWeight: 600 }}
              />
            )}
          </Stack>

          <Typography variant="caption" color="text.secondary" noWrap display="block">
            {formatMoney(item.unitPrice)}
            {item.taxRate > 0 ? ` · ${item.taxRate}% tax` : ''}
          </Typography>

          {isDeal && item.dealComponents && (
            <Stack spacing={0.25} sx={{ mt: 0.5, pl: 1, borderLeft: '2px solid', borderColor: 'divider' }}>
              {item.dealComponents.map((c, idx) => (
                <Typography key={idx} variant="caption" color="text.secondary" display="block">
                  {c.quantity}x {c.productName}
                  {c.variantLabel ? ` (${c.variantLabel})` : ''}
                </Typography>
              ))}
            </Stack>
          )}
        </Box>

        <Tooltip title="Remove item">
          <IconButton size="small" onClick={() => onRemove(item.key)} aria-label={`Remove ${item.name}`}>
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>

      <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.75 }}>
        <Stack
          direction="row"
          alignItems="center"
          sx={{ border: 1, borderColor: 'divider', borderRadius: 1.5, overflow: 'hidden' }}
        >
          <IconButton size="small" onClick={() => onStep(item.key, -1)} disabled={item.quantity <= 1} sx={{ borderRadius: 0 }}>
            <RemoveIcon sx={{ fontSize: 16 }} />
          </IconButton>
          <InputBase
            value={item.quantity}
            onChange={(e) => onQuantity(item.key, Number(e.target.value.replace(/[^0-9]/g, '')) || 1)}
            inputProps={{ style: { textAlign: 'center', width: 38, fontSize: '0.8125rem', fontWeight: 700 } }}
          />
          <IconButton size="small" onClick={() => onStep(item.key, 1)} sx={{ borderRadius: 0 }}>
            <AddIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Stack>

        <Tooltip title={allowPriceOverride ? 'Edit price or discount' : 'Edit discount'}>
          <IconButton size="small" onClick={openEditor}>
            <EditOutlinedIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>

        <Box sx={{ ml: 'auto', textAlign: 'right' }}>
          <Typography variant="body2" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatMoney(totals.total)}
          </Typography>
          {(item.discount > 0 || totals.tax > 0) && (
            <Typography variant="caption" color="text.secondary">
              {item.discount > 0 ? `−${formatMoney(item.discount)} disc` : ''}
              {item.discount > 0 && totals.tax > 0 ? ' · ' : ''}
              {totals.tax > 0 ? `+${formatMoney(totals.tax)} tax` : ''}
            </Typography>
          )}
        </Box>
      </Stack>

      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Stack spacing={1.5} sx={{ p: 2, width: 240 }}>
          <Typography variant="subtitle2">Adjust line</Typography>
          <TextField
            label="Unit price"
            value={priceDraft}
            onChange={(e) => setPriceDraft(e.target.value)}
            disabled={!allowPriceOverride || isDeal}
            fullWidth
          />
          <TextField
            label="Line discount"
            value={discountDraft}
            onChange={(e) => setDiscountDraft(e.target.value)}
            fullWidth
          />
          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button size="small" color="inherit" onClick={() => setAnchor(null)}>Cancel</Button>
            <Button size="small" variant="contained" onClick={apply}>Apply</Button>
          </Stack>
        </Stack>
      </Popover>
    </Box>
  );
}