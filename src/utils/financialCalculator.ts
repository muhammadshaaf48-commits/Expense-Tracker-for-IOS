import {
  Budget,
  CATEGORIES,
  CategoryMeta,
  Transaction,
  TransactionCategory,
} from '../types/finance';
import {
  daysInMonth,
  elapsedDaysInMonth,
  formatShortMonth,
  getMonthKeyFromISO,
  shiftMonthKey,
} from './date';

export interface CategorySpendingItem {
  category: CategoryMeta;
  amount: number;
  percentage: number;
  count: number;
}

export interface MonthlyCashFlowPoint {
  monthKey: string;
  label: string;
  income: number;
  expense: number;
}

export interface DailySpendingPoint {
  day: number;
  amount: number;
}

export interface BudgetStatus {
  budget: Budget;
  spent: number;
  remaining: number;
  utilizationPercentage: number;
  isApproachingLimit: boolean;
  isExceeded: boolean;
}

function toCents(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100);
}

function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

export function totalIncome(transactions: Transaction[]): number {
  const cents = transactions
    .filter((tx) => tx.type === 'income')
    .reduce((acc, tx) => acc + toCents(tx.amount), 0);
  return fromCents(cents);
}

export function totalExpenses(transactions: Transaction[]): number {
  const cents = transactions
    .filter((tx) => tx.type === 'expense')
    .reduce((acc, tx) => acc + toCents(tx.amount), 0);
  return fromCents(cents);
}

/** Available Balance = Starting Balance + Total Income - Total Expenses */
export function availableBalance(startingBalance: number, transactions: Transaction[]): number {
  const cents =
    toCents(startingBalance) +
    toCents(totalIncome(transactions)) -
    toCents(totalExpenses(transactions));
  return fromCents(cents);
}

export function transactionsInMonth(monthKey: string, transactions: Transaction[]): Transaction[] {
  return transactions.filter((tx) => getMonthKeyFromISO(tx.date) === monthKey);
}

export function monthlyIncome(transactions: Transaction[], monthKey: string): number {
  return totalIncome(transactionsInMonth(monthKey, transactions));
}

export function monthlyExpenses(transactions: Transaction[], monthKey: string): number {
  return totalExpenses(transactionsInMonth(monthKey, transactions));
}

/** Monthly Net Savings = Monthly Income - Monthly Expenses */
export function monthlyNetSavings(transactions: Transaction[], monthKey: string): number {
  return fromCents(
    toCents(monthlyIncome(transactions, monthKey)) -
      toCents(monthlyExpenses(transactions, monthKey)),
  );
}

export function categoryExpenses(
  transactions: Transaction[],
  category: TransactionCategory,
  monthKey: string,
): number {
  const cents = transactionsInMonth(monthKey, transactions)
    .filter((tx) => tx.type === 'expense' && tx.category === category)
    .reduce((acc, tx) => acc + toCents(tx.amount), 0);
  return fromCents(cents);
}

/** Budget Remaining = Budget Amount - Category Expenses */
export function budgetRemaining(budgetAmount: number, spent: number): number {
  return fromCents(toCents(budgetAmount) - toCents(spent));
}

/** Budget Utilization = (Category Expenses / Budget Amount) * 100 */
export function budgetUtilization(budgetAmount: number, spent: number): number {
  if (!Number.isFinite(budgetAmount) || budgetAmount <= 0) return 0;
  const pct = (spent / budgetAmount) * 100;
  return Number.isFinite(pct) ? Math.max(0, pct) : 0;
}

export function evaluateBudget(budget: Budget, transactions: Transaction[]): BudgetStatus {
  const spent = budget.category
    ? categoryExpenses(transactions, budget.category, budget.month)
    : monthlyExpenses(transactions, budget.month);

  const remaining = budgetRemaining(budget.budgetAmount, spent);
  const utilizationPercentage = budgetUtilization(budget.budgetAmount, spent);

  return {
    budget,
    spent,
    remaining,
    utilizationPercentage,
    isApproachingLimit: utilizationPercentage >= 80 && utilizationPercentage < 100,
    isExceeded: budget.budgetAmount > 0 && spent > budget.budgetAmount,
  };
}

/** Savings Progress = (Current Savings / Target Amount) * 100 */
export function savingsProgress(currentAmount: number, targetAmount: number): number {
  if (!Number.isFinite(targetAmount) || targetAmount <= 0) return 0;
  const clampedCurrent = Math.max(0, currentAmount);
  const pct = (clampedCurrent / targetAmount) * 100;
  if (!Number.isFinite(pct)) return 0;
  return Math.min(100, Math.max(0, pct));
}

export function expenseBreakdown(transactions: Transaction[], monthKey: string): CategorySpendingItem[] {
  const monthExpenses = transactionsInMonth(monthKey, transactions).filter(
    (tx) => tx.type === 'expense',
  );
  const totalCents = monthExpenses.reduce((acc, tx) => acc + toCents(tx.amount), 0);
  if (totalCents <= 0) return [];

  const grouped = new Map<TransactionCategory, { cents: number; count: number }>();
  for (const tx of monthExpenses) {
    const prev = grouped.get(tx.category) ?? { cents: 0, count: 0 };
    grouped.set(tx.category, { cents: prev.cents + toCents(tx.amount), count: prev.count + 1 });
  }

  return Array.from(grouped.entries())
    .map(([categoryId, data]) => ({
      category: CATEGORIES[categoryId],
      amount: fromCents(data.cents),
      percentage: (data.cents / totalCents) * 100,
      count: data.count,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function monthlyTrend(
  transactions: Transaction[],
  endingMonthKey: string,
  monthsCount = 6,
): MonthlyCashFlowPoint[] {
  const result: MonthlyCashFlowPoint[] = [];
  for (let offset = monthsCount - 1; offset >= 0; offset -= 1) {
    const key = shiftMonthKey(endingMonthKey, -offset);
    result.push({
      monthKey: key,
      label: formatShortMonth(key),
      income: monthlyIncome(transactions, key),
      expense: monthlyExpenses(transactions, key),
    });
  }
  return result;
}

export function dailySpending(transactions: Transaction[], monthKey: string): DailySpendingPoint[] {
  const totalDays = daysInMonth(monthKey);
  const byDay = new Map<number, number>();
  for (const tx of transactionsInMonth(monthKey, transactions)) {
    if (tx.type !== 'expense') continue;
    const day = new Date(tx.date).getDate();
    byDay.set(day, (byDay.get(day) ?? 0) + toCents(tx.amount));
  }
  const points: DailySpendingPoint[] = [];
  for (let d = 1; d <= totalDays; d += 1) {
    points.push({ day: d, amount: fromCents(byDay.get(d) ?? 0) });
  }
  return points;
}

export function averageDailySpending(transactions: Transaction[], monthKey: string): number {
  const total = monthlyExpenses(transactions, monthKey);
  if (total <= 0) return 0;
  const elapsed = elapsedDaysInMonth(monthKey);
  return Math.round((total / elapsed) * 100) / 100;
}

export function monthOverMonthExpenseChange(
  transactions: Transaction[],
  currentMonthKey: string,
): number | null {
  const curr = monthlyExpenses(transactions, currentMonthKey);
  const prev = monthlyExpenses(transactions, shiftMonthKey(currentMonthKey, -1));
  if (prev <= 0) return null;
  const pct = ((curr - prev) / prev) * 100;
  return Number.isFinite(pct) ? pct : null;
}
