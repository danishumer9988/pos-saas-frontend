import type { Customer, ID, Product, ProductVariant } from './domain';

export interface CartItemDealComponent {
  productId: string;
  productName: string;
  quantity: number;
  variantSku?: string;
  variantLabel?: string;
}

export interface CartItem {
  key: string;
  productId: ID | null;
  variantId?: ID;
  name: string;
  sku: string;
  unit: string;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  discount: number;
  taxRate: number;
  taxInclusive: boolean;
  availableStock: number;
  imageUrl: string;
  dealId?: string;
  dealName?: string;
  dealComponents?: CartItemDealComponent[];
}

export interface PendingOrder {
  id: string;
  reference: string;
  items: CartItem[];
  orderDiscount: number;
  note: string;
  customer: Customer | null;
  orderType: 'dine_in' | 'take_away' | 'delivery';
  tableId?: string;
  tableName?: string;
  total: number;
  heldAt: string;
}

export function cartKey(product: Product, variant?: ProductVariant): string {
  return variant ? product.id + ':' + variant.id : product.id;
}

export function toCartItem(product: Product, variant?: ProductVariant): CartItem {
  return {
    key: cartKey(product, variant),
    productId: product.id,
    variantId: variant?.id,
    name: variant ? product.name + ' — ' + variant.label : product.name,
    sku: variant ? variant.sku : product.sku,
    unit: product.unit,
    unitPrice: variant ? variant.price : product.salePrice,
    originalPrice: variant ? variant.price : product.salePrice,
    quantity: 1,
    discount: 0,
    taxRate: product.taxRate,
    taxInclusive: product.taxInclusive,
    availableStock: variant ? variant.stock : Math.max(product.stock - product.reserved, 0),
    imageUrl: product.imageUrl,
  };
}