import { env } from '../config/env';
import { catalogService as realCatalog } from './real/catalogService';
import { catalogService as mockCatalog } from './mock/catalogService';

export const catalogService = env.useMock ? mockCatalog : realCatalog;
export type { StockStatusFilter, ProductFilters } from './real/catalogService';