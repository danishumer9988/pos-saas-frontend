import { http } from './http';
import type { Paginated } from '../transport';
import type {
  AdjustmentReason, Brand, Category, Product, StockCount, StockMovement,
} from '../../types/domain';

export type StockStatusFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock' | 'inactive';

export interface ProductFilters {
  search?: string;
  categoryId?: string;
  brandId?: string;
  supplierId?: string;
  status?: 'all' | 'active' | 'inactive';
  stock?: StockStatusFilter;
  isOngoing?: boolean;
}

function unwrap<T>(res: Paginated<T> | T[] | null | undefined): T[] {
  if (Array.isArray(res)) return res;
  if (res && 'rows' in res && Array.isArray(res.rows)) return res.rows;
  return [];
}

function mapProduct(p: any): Product {
  if (!p) return p;
  return {
    ...p,
    salePrice: p.sale_price ?? p.salePrice ?? 0,
    costPrice: p.cost_price ?? p.costPrice ?? 0,
    taxRate: Number(p.tax_rate ?? p.taxRate ?? 0),
    reorderLevel: p.reorder_level ?? p.reorderLevel ?? 0,
    categoryName: p.categoryName ?? p.category_name ?? '',
    brandName: p.brandName ?? p.brand_name ?? '',
    categoryId: p.categoryId ?? p.category_id ?? '',
    brandId: p.brandId ?? p.brand_id ?? '',
    isOngoing: p.is_ongoing ?? p.isOngoing ?? false,
    hasVariants: p.has_variants ?? p.hasVariants ?? false,
    variants: (p.variants || []).map((v: any) => ({ ...v, price: v.price ?? 0, stock: v.stock ?? 0 })),
    stock: p.stock ?? 0,
    reserved: p.reserved ?? 0,
  };
}

export const catalogService = {
  async listCategories(): Promise<Category[]> {
    return unwrap(await http.get<Category[]>('/categories'));
  },
  async createCategory(payload: { name: string; unit_options?: string[]; display_order?: number; color?: string; overwrite_display_order?: boolean }): Promise<Category> {
    return http.post<Category>('/categories', payload);
  },
  async updateCategory(id: string, payload: { name?: string; unit_options?: string[]; display_order?: number; color?: string; overwrite_display_order?: boolean }): Promise<Category> {
    return http.patch<Category>(`/categories/${id}`, payload);
  },
  async deleteCategory(id: string): Promise<void> {
    return http.delete<void>(`/categories/${id}`);
  },
  async listBrands(): Promise<Brand[]> {
    return unwrap(await http.get<Brand[]>('/brands'));
  },
  async listProducts(filters: ProductFilters = {}): Promise<Product[]> {
    return unwrap(await http.get<any>('/products', { query: filters })).map(mapProduct);
  },
  async getProduct(id: string): Promise<Product> {
    return mapProduct(await http.get<any>(`/products/${id}`));
  },
  async createProduct(payload: Record<string, unknown>): Promise<Product> {
    return mapProduct(await http.post<any>('/products', payload));
  },
  async updateProduct(id: string, payload: Record<string, unknown>): Promise<Product> {
    return mapProduct(await http.patch<any>(`/products/${id}`, payload));
  },
  async deleteProduct(id: string): Promise<void> {
    return http.delete<void>(`/products/${id}`);
  },
  async findByBarcode(code: string): Promise<{ product: Product; variantId?: string } | null> {
    const res = await http.get<any>('/products/by-barcode', { query: { code } });
    if (!res) return null;
    return { product: mapProduct(res.product), variantId: res.variantId };
  },
  async listInventory(filters: ProductFilters = {}): Promise<Product[]> {
    return unwrap(await http.get<any>('/inventory', { query: filters })).map(mapProduct);
  },
  async listMovements(params: { productId?: string; type?: string; search?: string } = {}): Promise<StockMovement[]> {
    return unwrap(await http.get<any>('/stock-movements', { query: params }));
  },
  async adjustStock(payload: { productId: string; direction: 'increase' | 'decrease'; quantity: number; reason: AdjustmentReason; note: string; }): Promise<StockMovement> {
    return http.post<StockMovement>('/inventory/adjustments', payload);
  },
  async listCounts(): Promise<StockCount[]> {
    return unwrap(await http.get<any>('/inventory/counts'));
  },
  async listDeals(): Promise<any[]> {
    return unwrap(await http.get<any>('/deals'));
  },
  async getDeal(id: string): Promise<any> {
    return http.get<any>(`/deals/${id}`);
  },
  async createDeal(payload: any): Promise<any> {
    return http.post<any>('/deals', payload);
  },
  async updateDeal(id: string, payload: any): Promise<any> {
    return http.patch<any>(`/deals/${id}`, payload);
  },
  async deleteDeal(id: string): Promise<void> {
    return http.delete<void>(`/deals/${id}`);
  },
};