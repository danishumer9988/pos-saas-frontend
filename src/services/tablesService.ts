import { env } from '../config/env';
import { tablesService as realTables } from './real/tablesService';
import { tablesService as mockTables } from './mock/tablesService';

export const tablesService = env.useMock ? mockTables : realTables;
export type { Table, Floor } from './real/tablesService';