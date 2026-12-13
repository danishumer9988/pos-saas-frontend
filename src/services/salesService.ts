import { env } from '../config/env';
import { salesService as realSales } from './real/salesService';
import { salesService as mockSales } from './mock/salesService';

export const salesService = env.useMock ? mockSales : realSales;
export type { SaleFilters, CreateSalePayload } from './real/salesService';