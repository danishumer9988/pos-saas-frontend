import { ApiError } from '../errors';
import { request } from './transport';
import { store, nextId } from '../store';
import { stockStatus } from '../../data/catalog';
import type {
  AdjustmentReason, Brand, Category, Product, StockCount, StockMovement,
} from '../../types/domain';
import type { ProductFilters } from '../real/catalogService';

function matchesProduct(product: Product, filters: ProductFilters): boolean {
  const term = filters.search?.trim().toLowerCase();
  if (term) {
    const haystack = [product.name, product.sku, product.barcode, product.code, product.categoryName, product.brandName].join(' ').toLowerCase();
    if (!haystack.includes(term)) return false;
  }
  if (filters.categoryId && product.categoryId !== filters.categoryId) return false;
  if (filters.brandId && product.brandId !== filters.brandId) return false;
  if (filters.supplierId && product.supplierId !== filters.supplierId) return false;
  if (filters.status && filters.status !== 'all' && product.status !== filters.status) return false;
  if (filters.stock && filters.stock !== 'all' && stockStatus(product) !== filters.stock) return false;
  return true;
}

export const catalogService = {
  listCategories(): Promise<Category[]> {
    return request({ path: '/categories', resolve: () => store.categories });
  },
  createCategory(payload: { name: string; unit_options?: string[]; display_order?: number; color?: string; overwrite_display_order?: boolean }): Promise<Category> {
    return request({
      method: 'POST',
      path: '/categories',
      resolve: () => {
        const position = Math.max(0, Number(payload.display_order) || 0);
        if (payload.overwrite_display_order) {
          store.categories = store.categories.map((item) => (Number(item.display_order || 0) >= position
            ? { ...item, display_order: Number(item.display_order || 0) + 1 } : item));
        }
        const category: Category = {
          id: nextId('cat'),
          name: payload.name.trim(),
          productCount: 0,
          unit_options: payload.unit_options,
          display_order: payload.display_order,
          color: payload.color
        };
        store.categories = [...store.categories, category];
        return category;
      }
    });
  },
  updateCategory(id: string, payload: { name?: string; unit_options?: string[]; display_order?: number; color?: string; overwrite_display_order?: boolean }): Promise<Category> {
    return request({
      method: 'PATCH',
      path: '/categories/x',
      resolve: () => {
        const cat = store.categories.find(c => c.id === id);
        if (!cat) throw new ApiError(404, 'Category not found');
        if (payload.overwrite_display_order && payload.display_order !== undefined && payload.display_order !== cat.display_order) {
          const oldPosition = Number(cat.display_order || 0);
          const newPosition = Math.max(0, Number(payload.display_order) || 0);
          store.categories = store.categories.map((item) => {
            if (item.id === id) return item;
            let order = Number(item.display_order || 0);
            if (order > oldPosition) order -= 1;
            if (order >= newPosition) order += 1;
            return { ...item, display_order: order };
          });
        }
        const updated = { ...cat, ...payload };
        store.categories = store.categories.map(c => c.id === id ? updated : c);
        return updated;
      }
    });
  },
  deleteCategory(id: string): Promise<void> {
    return request({
      method: 'DELETE',
      path: '/categories/x',
      resolve: () => { store.categories = store.categories.filter((c) => c.id !== id); }
    });
  },
  listBrands(): Promise<Brand[]> {
    return request({ path: '/brands', resolve: () => store.brands });
  },
  listProducts(filters: ProductFilters = {}): Promise<Product[]> {
    return request({ path: '/products', resolve: () => store.products.filter((p) => matchesProduct(p, filters)) });
  },
  getProduct(id: string): Promise<Product> {
    return request({
      path: '/products/x',
      resolve: () => {
        const found = store.products.find((p) => p.id === id);
        if (!found) throw new ApiError(404, 'This product no longer exists.');
        return found;
      }
    });
  },
  createProduct(payload: Record<string, unknown>): Promise<Product> {
    return request({
      method: 'POST',
      path: '/products',
      resolve: () => {
        const categoryId = String(payload.categoryId || '');
        const position = Math.max(0, Number(payload.display_order) || 0);
        if (payload.overwrite_display_order) {
          store.products = store.products.map((item) => item.categoryId === categoryId && Number(item.display_order || 0) >= position
            ? { ...item, display_order: Number(item.display_order || 0) + 1 } : item);
        }
        const product = { ...payload, id: nextId('prd'), createdAt: new Date().toISOString() } as Product;
        store.products = [product, ...store.products];
        return product;
      }
    });
  },
  updateProduct(id: string, payload: Record<string, unknown>): Promise<Product> {
    return request({
      method: 'PATCH',
      path: '/products/x',
      resolve: () => {
        const index = store.products.findIndex((p) => p.id === id);
        if (index < 0) throw new ApiError(404, 'This product no longer exists.');
        const current = store.products[index];
        const oldCategoryId = current.categoryId;
        const newCategoryId = String(payload.categoryId || oldCategoryId);
        const oldPosition = Number(current.display_order || 0);
        const newPosition = Math.max(0, Number(payload.display_order ?? oldPosition) || 0);
        if (payload.overwrite_display_order && (oldCategoryId !== newCategoryId || oldPosition !== newPosition)) {
          store.products = store.products.map((item) => {
            if (item.id === id) return item;
            let order = Number(item.display_order || 0);
            if (item.categoryId === oldCategoryId && order > oldPosition) order -= 1;
            if (item.categoryId === newCategoryId && order >= newPosition) order += 1;
            return { ...item, display_order: order };
          });
        }
        const updated = { ...store.products.find((p) => p.id === id)!, ...payload };
        store.products = store.products.map((p) => p.id === id ? updated : p);
        return updated;
      }
    });
  },
  deleteProduct(id: string): Promise<void> {
    return request({
      method: 'DELETE',
      path: '/products/x',
      resolve: () => { store.products = store.products.filter((p) => p.id !== id); }
    });
  },
  findByBarcode(code: string): Promise<{ product: Product; variantId?: string } | null> {
    return request({
      path: '/products/barcode',
      resolve: () => {
        const trimmed = code.trim();
        for (const product of store.products) {
          if (product.status !== 'active') continue;
          if (product.barcode === trimmed || product.sku === trimmed || product.code === trimmed) return { product };
          const variant = product.variants.find((v) => v.barcode === trimmed || v.sku === trimmed);
          if (variant) return { product, variantId: variant.id };
        }
        return null;
      }
    });
  },
  listInventory(filters: ProductFilters = {}): Promise<Product[]> {
    return request({ path: '/inventory', resolve: () => store.products.filter((p) => matchesProduct(p, filters)) });
  },
  listMovements(params: { productId?: string; type?: string; search?: string } = {}): Promise<StockMovement[]> {
    return request({
      path: '/stock-movements',
      resolve: () => store.movements.filter((m) => {
        if (params.productId && m.productId !== params.productId) return false;
        if (params.type && params.type !== 'all' && m.type !== params.type) return false;
        const term = params.search?.trim().toLowerCase();
        if (term && !`${m.productName} ${m.sku} ${m.reference}`.toLowerCase().includes(term)) return false;
        return true;
      })
    });
  },
  adjustStock(payload: { productId: string; direction: 'increase' | 'decrease'; quantity: number; reason: AdjustmentReason; note: string; }): Promise<StockMovement> {
    return request({
      method: 'POST',
      path: '/inventory/adjustments',
      resolve: () => {
        const product = store.products.find((p) => p.id === payload.productId);
        if (!product) throw new ApiError(404, 'Select a product to adjust.');
        const delta = payload.direction === 'increase' ? payload.quantity : -payload.quantity;
        const updated = { ...product, stock: product.stock + delta };
        store.products = store.products.map((p) => (p.id === product.id ? updated : p));
        const movement: StockMovement = {
          id: nextId('mov'), productId: product.id, productName: product.name, sku: product.sku,
          type: 'adjustment', quantity: delta, balanceAfter: updated.stock,
          reference: 'ADJ-' + nextId('').replace('-', ''), reason: payload.reason, note: payload.note,
          userName: 'Admin', createdAt: new Date().toISOString().slice(0, 19),
        };
        store.movements = [movement, ...store.movements];
        return movement;
      }
    });
  },
  listCounts(): Promise<StockCount[]> {
    return request({ path: '/inventory/counts', resolve: () => store.counts });
  },
  listDeals(): Promise<any[]> {
    return request({ path: '/deals', resolve: () => [] });
  },
  getDeal(_id: string): Promise<any> {
    return request({ path: '/deals/x', resolve: () => ({}) });
  },
  createDeal(_payload: any): Promise<any> {
    return request({ method: 'POST', path: '/deals', resolve: () => ({}) });
  },
  updateDeal(_id: string, _payload: any): Promise<any> {
    return request({ method: 'PATCH', path: '/deals/x', resolve: () => ({}) });
  },
  deleteDeal(_id: string): Promise<void> {
    return request({ method: 'DELETE', path: '/deals/x', resolve: () => undefined });
  },
};