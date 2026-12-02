import React from 'react';
import { CATEGORIES, CurrencyCode, PAYMENT_METHODS, Transaction } from '../types/finance';
import { formatCurrency } from '../utils/currency';
import { formatReadableDate } from '../utils/date';
import { CategoryIcon } from './CategoryIcon';

interface TransactionRowProps {
  transaction: Transaction;
  currency: CurrencyCode;
  onSelect: (tx: Transaction) => void;
}

export const TransactionRow: React.FC<TransactionRowProps> = ({
  transaction,
  currency,
  onSelect,
}) => {
  const categoryLabel = CATEGORIES[transaction.category]?.label ?? transaction.category;
  const paymentLabel =
    PAYMENT_METHODS.find((p) => p.id === transaction.paymentMethod)?.label ??
    transaction.paymentMethod;
  const formattedAmount = formatCurrency(transaction.amount, currency, {
    explicitType: transaction.type,
  });

  return (
    <button
      type="button"
      onClick={() => onSelect(transaction)}
      className="w-full min-h-[64px] py-2.5 px-1 flex items-center gap-3 text-left rounded-xl hover:bg-slate-50 dark:hover:bg-white/[0.04] active:scale-[0.995] transition-all"
    >
      <CategoryIcon category={transaction.category} size="md" />

      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-[#14213D] dark:text-[#F8FAFC] truncate">
          {transaction.title}
        </div>
        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
          <span>{categoryLabel}</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span>{formatReadableDate(transaction.date)}</span>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <div
          className={`font-num text-sm font-bold ${
            transaction.type === 'income'
              ? 'text-[#16A34A]'
              : 'text-[#EF4444]'
          }`}
        >
          {formattedAmount}
        </div>
        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
          {paymentLabel}
        </div>
      </div>
    </button>
  );
};
