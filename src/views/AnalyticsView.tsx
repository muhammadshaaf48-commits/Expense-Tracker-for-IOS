import React, { useMemo } from 'react';
import { BarChart3, Lightbulb, TrendingDown, TrendingUp } from 'lucide-react';
import { Budget, CurrencyCode, Transaction } from '../types/finance';
import { formatCurrency } from '../utils/currency';
import { formatMonthTitle } from '../utils/date';
import {
  averageDailySpending,
  evaluateBudget,
  expenseBreakdown,
  monthOverMonthExpenseChange,
  monthlyExpenses,
  monthlyIncome,
  monthlyTrend,
  transactionsInMonth,
} from '../utils/financialCalculator';
import {
  ExpenseDonutChart,
  IncomeVsExpenseChart,
  MonthlyTrendChart,
} from '../components/Charts';
import { MonthSelector } from '../components/MonthSelector';

interface AnalyticsViewProps {
  transactions: Transaction[];
  budgets: Budget[];
  currency: CurrencyCode;
  selectedMonth: string;
  onChangeMonth: (nextMonth: string) => void;
  onAddTransaction: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  transactions,
  budgets,
  currency,
  selectedMonth,
  onChangeMonth,
  onAddTransaction,
}) => {
  const monthTxs = useMemo(
    () => transactionsInMonth(selectedMonth, transactions),
    [transactions, selectedMonth],
  );
  const income = useMemo(
    () => monthlyIncome(transactions, selectedMonth),
    [transactions, selectedMonth],
  );
  const expenses = useMemo(
    () => monthlyExpenses(transactions, selectedMonth),
    [transactions, selectedMonth],
  );
  const avgDaily = useMemo(
    () => averageDailySpending(transactions, selectedMonth),
    [transactions, selectedMonth],
  );
  const breakdown = useMemo(
    () => expenseBreakdown(transactions, selectedMonth),
    [transactions, selectedMonth],
  );
  const trend = useMemo(
    () => monthlyTrend(transactions, selectedMonth, 6),
    [transactions, selectedMonth],
  );
  const momChange = useMemo(
    () => monthOverMonthExpenseChange(transactions, selectedMonth),
    [transactions, selectedMonth],
  );

  const overallBudgetStatus = useMemo(() => {
    const overall = budgets.find((b) => b.month === selectedMonth && b.category === null);
    return overall ? evaluateBudget(overall, transactions) : null;
  }, [budgets, selectedMonth, transactions]);

  const topCategory = breakdown[0] ?? null;

  if (transactions.length === 0) {
    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#14213D] dark:text-[#F8FAFC]">
              Analytics
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Visual breakdown of your spending and cash flow
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-10 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center mx-auto">
            <BarChart3 className="w-7 h-7" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#14213D] dark:text-[#F8FAFC]">
            No Financial Data Yet
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Analytics are calculated directly from your recorded transactions. Add your first expense or income to generate charts and insights.
          </p>
          <button
            type="button"
            onClick={onAddTransaction}
            className="min-h-[44px] px-5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:opacity-95"
          >
            Add First Transaction
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14213D] dark:text-[#F8FAFC]">
            Analytics
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Reports for {formatMonthTitle(selectedMonth)}
          </p>
        </div>

        <div className="sm:w-72">
          <MonthSelector selectedMonth={selectedMonth} onChange={onChangeMonth} />
        </div>
      </div>

      {/* Financial Statistics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Income</div>
          <div className="mt-1.5 font-num text-lg font-bold text-[#16A34A] truncate">
            {formatCurrency(income, currency)}
          </div>
        </div>

        <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Expenses</div>
          <div className="mt-1.5 font-num text-lg font-bold text-[#EF4444] truncate">
            {formatCurrency(expenses, currency)}
          </div>
        </div>

        <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Avg Daily Spend</div>
          <div className="mt-1.5 font-num text-lg font-bold text-[#14213D] dark:text-[#F8FAFC] truncate">
            {formatCurrency(avgDaily, currency)}
          </div>
        </div>

        <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Transactions</div>
          <div className="mt-1.5 font-num text-lg font-bold text-[#14213D] dark:text-[#F8FAFC]">
            {monthTxs.length}
          </div>
        </div>

        <div className="col-span-2 sm:col-span-2 lg:col-span-1 bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Top Category</div>
          <div className="mt-1.5 text-sm font-bold text-[#14213D] dark:text-[#F8FAFC] truncate">
            {topCategory ? topCategory.category.label : 'None'}
          </div>
        </div>
      </div>

      {/* Expense Breakdown + Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-7 bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5">
          <h2 className="font-display text-base font-bold text-[#14213D] dark:text-[#F8FAFC]">
            Expense Breakdown
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            Category distribution for {formatMonthTitle(selectedMonth)}
          </p>

          {breakdown.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <ExpenseDonutChart
                breakdown={breakdown}
                totalFormatted={formatCurrency(expenses, currency)}
              />

              <div className="space-y-2.5">
                {breakdown.map((item) => (
                  <div key={item.category.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 font-medium text-[#14213D] dark:text-[#F8FAFC] truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.category.color }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.category.label}</span>
                      </span>
                      <span className="font-num font-semibold text-[#14213D] dark:text-[#F8FAFC] shrink-0">
                        {formatCurrency(item.amount, currency)} · {item.percentage.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, item.percentage)}%`,
                          backgroundColor: item.category.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No expenses recorded in {formatMonthTitle(selectedMonth)}.
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-[#2563EB]" />
            <h2 className="font-display text-base font-bold text-[#14213D] dark:text-[#F8FAFC]">
              Monthly Insights
            </h2>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/10 text-sm">
            <div className="py-3 first:pt-0">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Highest Spending Category
              </div>
              <div className="mt-1 font-semibold text-[#14213D] dark:text-[#F8FAFC]">
                {topCategory
                  ? `${topCategory.category.label} accounts for ${topCategory.percentage.toFixed(1)}% (${formatCurrency(topCategory.amount, currency)}) of monthly spending.`
                  : `No expense categories recorded for ${formatMonthTitle(selectedMonth)}.`}
              </div>
            </div>

            <div className="py-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Month-over-Month Change
              </div>
              <div className="mt-1 flex items-center gap-2 font-semibold">
                {momChange === null ? (
                  <span className="text-slate-600 dark:text-slate-300">
                    No expenses recorded in the previous month for comparison.
                  </span>
                ) : (
                  <>
                    {momChange > 0 ? (
                      <TrendingUp className="w-4 h-4 text-[#EF4444] shrink-0" />
                    ) : (
                      <TrendingDown className="w-4 h-4 text-[#16A34A] shrink-0" />
                    )}
                    <span className={momChange > 0 ? 'text-[#EF4444]' : 'text-[#16A34A]'}>
                      {momChange >= 0 ? 'Up' : 'Down'} {Math.abs(momChange).toFixed(1)}% compared to last month
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="py-3 last:pb-0">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Overall Budget Utilization
              </div>
              <div className="mt-1 font-semibold text-[#14213D] dark:text-[#F8FAFC]">
                {overallBudgetStatus ? (
                  <span className="font-num">
                    {overallBudgetStatus.utilizationPercentage.toFixed(1)}% used ({formatCurrency(overallBudgetStatus.spent, currency)} of {formatCurrency(overallBudgetStatus.budget.budgetAmount, currency)})
                  </span>
                ) : (
                  <span className="text-slate-600 dark:text-slate-300">
                    No overall monthly budget set for {formatMonthTitle(selectedMonth)}.
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 6-Month Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-6 bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5">
          <h2 className="font-display text-base font-bold text-[#14213D] dark:text-[#F8FAFC]">
            Monthly Spending Trend
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            6-month expense history ending {formatMonthTitle(selectedMonth)}
          </p>
          <MonthlyTrendChart trend={trend} currency={currency} />
        </section>

        <section className="lg:col-span-6 bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5">
          <h2 className="font-display text-base font-bold text-[#14213D] dark:text-[#F8FAFC]">
            Income vs Expense
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            6-month cash flow comparison
          </p>
          <IncomeVsExpenseChart trend={trend} currency={currency} />
        </section>
      </div>
    </div>
  );
};
