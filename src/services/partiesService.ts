import { env } from '../config/env';
import { partiesService as realParties } from './real/partiesService';
import { partiesService as mockParties } from './mock/partiesService';

export const partiesService = env.useMock ? mockParties : realParties;
export type { PartyFilters } from './real/partiesService';