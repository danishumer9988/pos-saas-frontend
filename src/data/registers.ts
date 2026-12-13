import type { RegisterSession } from '../types/domain';
import { round2 } from '../utils/currency';

export function expectedCash(session: RegisterSession): number {
  return round2(
    session.openingCash + session.cashSales + (session.cashIn || 0)
      - session.cashRefunds - session.expenses - (session.cashOut || 0)
  );
}
