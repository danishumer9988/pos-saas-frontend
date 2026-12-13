import type { RegisterSession } from '../types/domain';
import { round2 } from '../utils/currency';

// Empty initial state: real register sessions are created through the register workflow.
export const REGISTER_NAMES = ['Counter 1', 'Counter 2', 'Godown Counter'];
export const registerSessions: RegisterSession[] = [];

export function expectedCash(session: RegisterSession): number {
  return round2(
    session.openingCash + session.cashSales + (session.cashIn || 0)
      - session.cashRefunds - session.expenses - (session.cashOut || 0)
  );
}
