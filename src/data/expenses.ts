import type { Expense, ExpenseCategory } from '../types/domain';

export const expenses: Expense[] = [];

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  rent: 'Rent',
  electricity: 'Electricity',
  internet: 'Internet',
  salaries: 'Salaries',
  transport: 'Transport',
  maintenance: 'Maintenance',
  marketing: 'Marketing',
  supplies: 'Supplies',
  other: 'Other',
};