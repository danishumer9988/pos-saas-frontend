import type { Brand, Category, Product } from '../types/domain';

/**
 * Product catalogue seed. Products start empty — the backend provides them.
 * Categories and brands are kept so the product form has valid dropdowns.
 */
export const categories: Category[] = [
  { id: 'cat-1', name: 'Fertilizers', productCount: 0 },
  { id: 'cat-2', name: 'Seeds', productCount: 0 },
  { id: 'cat-3', name: 'Pesticides', productCount: 0 },
  { id: 'cat-4', name: 'Herbicides', productCount: 0 },
  { id: 'cat-5', name: 'Micronutrients', productCount: 0 },
  { id: 'cat-6', name: 'Tools & Equipment', productCount: 0 },
];

export const brands: Brand[] = [
  { id: 'brd-1', name: 'Engro' },
  { id: 'brd-2', name: 'Fauji Fertilizer' },
  { id: 'brd-3', name: 'Syngenta' },
  { id: 'brd-4', name: 'Pioneer' },
  { id: 'brd-5', name: 'Bashir Agro' },
  { id: 'brd-6', name: 'AgriTools' },
];

export const products: Product[] = [];

export function stockStatus(
  product: Pick<Product, 'stock' | 'reorderLevel' | 'status'>
): 'in_stock' | 'low_stock' | 'out_of_stock' | 'inactive' {
  if (product.status === 'inactive') return 'inactive';
  if (product.stock <= 0) return 'out_of_stock';
  if (product.stock <= product.reorderLevel) return 'low_stock';
  return 'in_stock';
}