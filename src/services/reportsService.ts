import { env } from '../config/env';
import { reportsService as realReports } from './real/reportsService';
import { reportsService as mockReports } from './mock/reportsService';

export const reportsService = env.useMock ? mockReports : realReports;
export type { RangeKey, DashboardData } from './real/reportsService';