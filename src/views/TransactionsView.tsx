import React, { useMemo, useState } from 'react';
import { Plus, RotateCcw, Search } from 'lucide-react';
import {
  CATEGORIES,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  Transaction,
  TransactionCategory,
  TransactionDateFilter,
  TransactionSortOrder,
  TransactionType,
} from '../types/finance';
import { formatCurrency } from '../utils/currency';
import { formatMonthTitle, getMonthKeyFromISO } from '../utils/date';
import { TransactionRow } from '../components/TransactionRow';

interface TransactionsViewProps {
  transactions: Transaction[];
  currency: CurrencyCode;
  selectedMonth: string;
  onSelectTransaction: (tx: Transaction) => void;
  onAddTransaction: () => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  transactions,
  currency,
  selectedMonth,
  onSelectTransaction,
  onAddTransaction,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | TransactionCategory>('all');
  const [dateFilter, setDateFilter] = useState<TransactionDateFilter>('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [sortOrder, setSortOrder] = useState<TransactionSortOrder>('newestFirst');

  const categoryOptions = useMemo(() => {
    if (typeFilter === 'expense') return EXPENSE_CATEGORIES;
    if (typeFilter === 'income') return INCOME_CATEGORIES;
    return Object.values(CATEGORIES);
  }, [typeFilter]);

  const handleTypeChange = (nextType: 'all' | TransactionType) => {
    setTypeFilter(nextType);
    if (nextType !== 'all' && categoryFilter !== 'all') {
      const catMeta = CATEGORIES[categoryFilter];
      if (!catMeta || catMeta.type !== nextType) {
        setCategoryFilter('all');
      }
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setDateFilter('all');
    setCustomStart('');
    setCustomEnd('');
    setSortOrder('newestFirst');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    typeFilter !== 'all' ||
    categoryFilter !== 'all' ||
    dateFilter !== 'all' ||
    sortOrder !== 'newestFirst';

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const startMs = customStart ? new Date(`${customStart}T00:00:00`).getTime() : null;
    const endMs = customEnd ? new Date(`${customEnd}T23:59:59.999`).getTime() : null;

    const matched = transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;

      if (dateFilter === 'selectedMonth' && getMonthKeyFromISO(tx.date) !== selectedMonth) {
        return false;
      }
      const txMs = new Date(tx.date).getTime();
      if (dateFilter === 'last30Days' && txMs < thirtyDaysAgo) {
        return false;
      }
      if (dateFilter === 'customRange') {
        if (startMs !== null && !Number.isNaN(startMs) && txMs < startMs) return false;
        if (endMs !== null && !Number.isNaN(endMs) && txMs > endMs) return false;
      }

      if (q) {
        const catLabel = (CATEGORIES[tx.category]?.label ?? '').toLowerCase();
        const hay = `${tx.title.toLowerCase()} ${tx.note.toLowerCase()} ${catLabel}`;
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    return matched.sort((a, b) => {
      switch (sortOrder) {
        case 'oldestFirst':
          return new Date(a.date).getTime() - new Date(b.date).getTime();
        case 'highestAmount':
          return b.amount - a.amount;
        case 'lowestAmount':
          return a.amount - b.amount;
        case 'newestFirst':
        default:
          return new Date(b.date).getTime() - new Date(a.date).getTime();
      }
    });
  }, [
    transactions,
    searchQuery,
    typeFilter,
    categoryFilter,
    dateFilter,
    customStart,
    customEnd,
    selectedMonth,
    sortOrder,
  ]);

  const filteredNet = useMemo(() => {
    return filteredTransactions.reduce(
      (acc, tx) => acc + (tx.type === 'income' ? tx.amount : -tx.amount),
      0,
    );
  }, [filteredTransactions]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14213D] dark:text-[#F8FAFC]">
            Transactions
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-num">
            {filteredTransactions.length} {filteredTransactions.length === 1 ? 'record' : 'records'} · Net{' '}
            {formatCurrency(filteredNet, currency, { showSign: true })}
          </p>
        </div>

        <button
          type="button"
          onClick={onAddTransaction}
          className="min-h-[44px] px-4 rounded-xl bg-[#2563EB] text-white text-sm font-semibold inline-flex items-center gap-1.5 hover:opacity-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add</span>
        </button>
      </div>

      {/* Search and Filter Toolbar */}
      <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, note, or category..."
            aria-label="Search transactions"
            className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* Segmented Type Filter */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-[#101827] rounded-xl">
            {(['all', 'expense', 'income'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleTypeChange(opt)}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                  typeFilter === opt
                    ? 'bg-white dark:bg-[#192234] text-[#14213D] dark:text-[#F8FAFC] shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {opt === 'all' ? 'All' : opt === 'expense' ? 'Expenses' : 'Income'}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | TransactionCategory)}
            aria-label="Filter by category"
            className="min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
          >
            <option value="all">All Categories</option>
            {categoryOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as TransactionDateFilter)}
            aria-label="Filter by date range"
            className="min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
          >
            <option value="all">All Dates</option>
            <option value="selectedMonth">{formatMonthTitle(selectedMonth)}</option>
            <option value="last30Days">Last 30 Days</option>
            <option value="customRange">Custom Date Range</option>
          </select>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as TransactionSortOrder)}
            aria-label="Sort transactions"
            className="min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
          >
            <option value="newestFirst">Newest First</option>
            <option value="oldestFirst">Oldest First</option>
            <option value="highestAmount">Highest Amount</option>
            <option value="lowestAmount">Lowest Amount</option>
          </select>
        </div>

        {dateFilter === 'customRange' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                From
              </label>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                To
              </label>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>
        )}

        {hasActiveFilters && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[36px] px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:opacity-80"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        )}
      </div>

      {/* Transaction List */}
      <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-5">
        {filteredTransactions.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-white/10">
            {filteredTransactions.map((tx) => (
              <TransactionRow
                key={tx.id}
                transaction={tx}
                currency={currency}
                onSelect={onSelectTransaction}
              />
            ))}
          </div>
        ) : (
          <div className="py-12 text-center space-y-3">
            <p className="text-sm font-semibold text-[#14213D] dark:text-[#F8FAFC]">
              {transactions.length === 0 ? 'No transactions recorded yet' : 'No matching transactions'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
              {transactions.length === 0
                ? 'Tap Add to record your first income or expense.'
                : 'Try adjusting your search keywords, category, or date filter.'}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] px-5 rounded-xl border border-slate-200 dark:border-white/15 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-white/10"
              >
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={onAddTransaction}
                className="min-h-[44px] px-5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:opacity-95"
              >
                Add Transaction
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
