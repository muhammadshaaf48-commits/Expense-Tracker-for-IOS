import React, { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  ChevronRight,
  MinusCircle,
  PlusCircle,
  Wallet,
} from 'lucide-react';
import { CurrencyCode, Transaction, TransactionType, UserSettings } from '../types/finance';
import { formatCurrency } from '../utils/currency';
import { formatMonthTitle } from '../utils/date';
import {
  availableBalance,
  dailySpending,
  monthlyExpenses,
  monthlyIncome,
  monthlyNetSavings,
  transactionsInMonth,
} from '../utils/financialCalculator';
import { DailySpendingChart } from '../components/Charts';
import { MonthSelector } from '../components/MonthSelector';
import { TransactionRow } from '../components/TransactionRow';

interface HomeViewProps {
  transactions: Transaction[];
  settings: UserSettings;
  selectedMonth: string;
  onChangeMonth: (nextMonth: string) => void;
  onQuickAdd: (type: TransactionType) => void;
  onViewReports: () => void;
  onViewAllTransactions: () => void;
  onSelectTransaction: (tx: Transaction) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  transactions,
  settings,
  selectedMonth,
  onChangeMonth,
  onQuickAdd,
  onViewReports,
  onViewAllTransactions,
  onSelectTransaction,
}) => {
  const currency: CurrencyCode = settings.currency;

  const balance = useMemo(
    () => availableBalance(settings.startingBalance, transactions),
    [settings.startingBalance, transactions],
  );
  const income = useMemo(
    () => monthlyIncome(transactions, selectedMonth),
    [transactions, selectedMonth],
  );
  const expenses = useMemo(
    () => monthlyExpenses(transactions, selectedMonth),
    [transactions, selectedMonth],
  );
  const netSavings = useMemo(
    () => monthlyNetSavings(transactions, selectedMonth),
    [transactions, selectedMonth],
  );
  const dailyPoints = useMemo(
    () => dailySpending(transactions, selectedMonth),
    [transactions, selectedMonth],
  );
  const hasMonthlySpending = useMemo(
    () => dailyPoints.some((p) => p.amount > 0),
    [dailyPoints],
  );

  const recentFive = useMemo(() => {
    const inMonth = transactionsInMonth(selectedMonth, transactions);
    const pool = inMonth.length > 0 ? inMonth : transactions;
    return [...pool]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);
  }, [transactions, selectedMonth]);

  const greetingName = settings.name.trim();

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14213D] dark:text-[#F8FAFC]">
            {greetingName ? `Hi, ${greetingName}` : 'Overview'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Financial summary for {formatMonthTitle(selectedMonth)}
          </p>
        </div>

        <div className="sm:w-72">
          <MonthSelector selectedMonth={selectedMonth} onChange={onChangeMonth} />
        </div>
      </div>

      {/* Hero Balance + Monthly Income / Expense */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 rounded-2xl bg-[#14213D] text-white p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-white/70">Total Available Balance</div>
              <div className="mt-1.5 font-num text-3xl sm:text-4xl font-bold tracking-tight">
                {formatCurrency(balance, currency)}
              </div>
            </div>
            <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5 text-white" />
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/15 grid grid-cols-2 gap-4 text-xs">
            <div>
              <div className="text-white/65">Starting Balance</div>
              <div className="mt-0.5 font-num text-sm font-semibold">
                {formatCurrency(settings.startingBalance, currency)}
              </div>
            </div>
            <div>
              <div className="text-white/65">Monthly Net Savings</div>
              <div
                className={`mt-0.5 font-num text-sm font-semibold ${
                  netSavings >= 0 ? 'text-emerald-300' : 'text-red-300'
                }`}
              >
                {formatCurrency(netSavings, currency, { showSign: true })}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-2 gap-3 sm:gap-4">
          <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Monthly Income
              </span>
              <span className="w-9 h-9 rounded-xl bg-emerald-500/10 text-[#16A34A] flex items-center justify-center shrink-0">
                <ArrowDownLeft className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-4">
              <div className="font-num text-xl sm:text-2xl font-bold text-[#16A34A] truncate">
                {formatCurrency(income, currency)}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {formatMonthTitle(selectedMonth)}
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Monthly Expenses
              </span>
              <span className="w-9 h-9 rounded-xl bg-red-500/10 text-[#EF4444] flex items-center justify-center shrink-0">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-4">
              <div className="font-num text-xl sm:text-2xl font-bold text-[#EF4444] truncate">
                {formatCurrency(expenses, currency)}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {formatMonthTitle(selectedMonth)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => onQuickAdd('expense')}
          className="min-h-[52px] px-3 py-3 rounded-2xl bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 hover:bg-slate-50 dark:hover:bg-white/[0.04] active:scale-[0.99] transition-all"
        >
          <MinusCircle className="w-5 h-5 text-[#EF4444] shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-[#14213D] dark:text-[#F8FAFC]">
            Add Expense
          </span>
        </button>

        <button
          type="button"
          onClick={() => onQuickAdd('income')}
          className="min-h-[52px] px-3 py-3 rounded-2xl bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 hover:bg-slate-50 dark:hover:bg-white/[0.04] active:scale-[0.99] transition-all"
        >
          <PlusCircle className="w-5 h-5 text-[#16A34A] shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-[#14213D] dark:text-[#F8FAFC]">
            Add Income
          </span>
        </button>

        <button
          type="button"
          onClick={onViewReports}
          className="min-h-[52px] px-3 py-3 rounded-2xl bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 hover:bg-slate-50 dark:hover:bg-white/[0.04] active:scale-[0.99] transition-all"
        >
          <BarChart3 className="w-5 h-5 text-[#2563EB] shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-[#14213D] dark:text-[#F8FAFC]">
            View Reports
          </span>
        </button>
      </div>

      {/* Spending Overview & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-6 bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#14213D] dark:text-[#F8FAFC]">
                Spending Overview
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily expenses in {formatMonthTitle(selectedMonth)}
              </p>
            </div>
          </div>

          {hasMonthlySpending ? (
            <DailySpendingChart points={dailyPoints} currency={currency} />
          ) : (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                No expenses recorded for {formatMonthTitle(selectedMonth)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add an expense to see your daily spending pattern.
              </p>
            </div>
          )}
        </section>

        <section className="lg:col-span-6 bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="font-display text-base font-bold text-[#14213D] dark:text-[#F8FAFC]">
              Recent Transactions
            </h2>
            {transactions.length > 0 && (
              <button
                type="button"
                onClick={onViewAllTransactions}
                className="min-h-[36px] px-2 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:opacity-80"
              >
                <span>See All</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {recentFive.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-white/10">
              {recentFive.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  transaction={tx}
                  currency={currency}
                  onSelect={onSelectTransaction}
                />
              ))}
            </div>
          ) : (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                No transactions yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                Start by recording an expense or income, or load sample data in Profile to explore.
              </p>
              <button
                type="button"
                onClick={() => onQuickAdd('expense')}
                className="min-h-[44px] px-5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:opacity-95"
              >
                Record First Transaction
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
