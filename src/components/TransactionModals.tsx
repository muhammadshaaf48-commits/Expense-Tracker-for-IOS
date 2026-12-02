import React, { useState } from 'react';
import { Pencil, Trash2, X } from 'lucide-react';
import {
  CATEGORIES,
  CURRENCIES,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  PaymentMethod,
  Transaction,
  TransactionCategory,
  TransactionType,
} from '../types/finance';
import { editableAmountString, formatCurrency, parseDecimalInput } from '../utils/currency';
import { formatReadableDateTime, toLocalDateTimeInputValue } from '../utils/date';
import { CategoryIcon } from './CategoryIcon';
import { ConfirmModal } from './ConfirmModal';

interface TransactionFormModalProps {
  currency: CurrencyCode;
  initialType: TransactionType;
  existingTransaction: Transaction | null;
  onClose: () => void;
  onSave: (data: {
    title: string;
    amount: number;
    type: TransactionType;
    category: TransactionCategory;
    date: string;
    paymentMethod: PaymentMethod;
    note: string;
  }) => void;
  onDelete?: (tx: Transaction) => void;
}

export const TransactionFormModal: React.FC<TransactionFormModalProps> = ({
  currency,
  initialType,
  existingTransaction,
  onClose,
  onSave,
  onDelete,
}) => {
  const [type, setType] = useState<TransactionType>(existingTransaction?.type ?? initialType);
  const [title, setTitle] = useState(existingTransaction?.title ?? '');
  const [amountText, setAmountText] = useState(
    existingTransaction ? editableAmountString(existingTransaction.amount) : '',
  );
  const [category, setCategory] = useState<TransactionCategory>(
    existingTransaction?.category ??
      (initialType === 'expense' ? 'foodAndDining' : 'salary'),
  );
  const [dateInput, setDateInput] = useState(
    toLocalDateTimeInputValue(existingTransaction?.date ?? new Date().toISOString()),
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    existingTransaction?.paymentMethod ?? 'debitCard',
  );
  const [note, setNote] = useState(existingTransaction?.note ?? '');
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const availableCategories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const list = nextType === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
    if (!list.some((c) => c.id === category)) {
      setCategory(list[0].id);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const parsedAmount = parseDecimalInput(amountText);

    if (!trimmedTitle) {
      setError('Please enter a transaction title.');
      return;
    }
    if (parsedAmount === null || parsedAmount <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }

    const parsedDate = new Date(dateInput);
    const isoDate = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    onSave({
      title: trimmedTitle,
      amount: parsedAmount,
      type,
      category,
      date: isoDate,
      paymentMethod,
      note: note.trim(),
    });
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-label={existingTransaction ? 'Edit Transaction' : 'New Transaction'}
      >
        <form
          onSubmit={handleSubmit}
          className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#192234] border border-slate-200 dark:border-white/10 p-5 sm:p-6 space-y-4 shadow-xl"
        >
          <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" aria-hidden="true" />

          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#14213D] dark:text-[#F8FAFC]">
              {existingTransaction
                ? 'Edit Transaction'
                : type === 'expense'
                  ? 'New Expense'
                  : 'New Income'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-[#101827] rounded-xl">
            {(['expense', 'income'] as TransactionType[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleTypeChange(opt)}
                className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors ${
                  type === opt
                    ? 'bg-white dark:bg-[#192234] text-[#14213D] dark:text-[#F8FAFC] shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {opt === 'expense' ? 'Expense' : 'Income'}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              placeholder="e.g., Grocery Store"
              required
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Amount
            </label>
            <div className="flex items-center min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 focus-within:border-[#2563EB]">
              <span className="text-sm font-semibold text-slate-500 mr-2">
                {CURRENCIES[currency].symbol}
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                value={amountText}
                onChange={(e) => {
                  setAmountText(e.target.value);
                  setError(null);
                }}
                placeholder="0.00"
                required
                className="w-full bg-transparent text-base font-num font-semibold outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TransactionCategory)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
              >
                {availableCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.id} value={pm.id}>
                    {pm.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Date &amp; Time
            </label>
            <input
              type="datetime-local"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Notes (Optional)
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Add a description or memo..."
              className="w-full p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-[#EF4444]" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3 pt-1">
            {existingTransaction && onDelete && (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="min-h-[46px] px-4 rounded-xl border border-red-200 dark:border-red-500/30 text-sm font-semibold text-[#EF4444] flex items-center justify-center gap-1.5 hover:bg-red-50 dark:hover:bg-red-500/10"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            )}
            <button
              type="submit"
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:opacity-95 active:scale-[0.99] transition-all"
            >
              Save Transaction
            </button>
          </div>
        </form>
      </div>

      <ConfirmModal
        open={showDeleteConfirm}
        title="Delete this transaction?"
        description="This action cannot be undone and will recalculate your balance and analytics."
        onConfirm={() => {
          setShowDeleteConfirm(false);
          if (existingTransaction && onDelete) onDelete(existingTransaction);
        }}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </>
  );
};

interface TransactionDetailModalProps {
  transaction: Transaction;
  currency: CurrencyCode;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  transaction,
  currency,
  onClose,
  onEdit,
  onDelete,
}) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const categoryLabel = CATEGORIES[transaction.category]?.label ?? transaction.category;
  const paymentLabel =
    PAYMENT_METHODS.find((p) => p.id === transaction.paymentMethod)?.label ??
    transaction.paymentMethod;

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Transaction Details"
      >
        <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#192234] border border-slate-200 dark:border-white/10 p-6 space-y-5 shadow-xl">
          <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" aria-hidden="true" />

          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#14213D] dark:text-[#F8FAFC]">
              Transaction Details
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-col items-center text-center py-2">
            <CategoryIcon category={transaction.category} size="lg" />
            <h3 className="mt-3 font-display text-lg font-bold">{transaction.title}</h3>
            <div
              className={`mt-1 font-num text-3xl font-bold ${
                transaction.type === 'income' ? 'text-[#16A34A]' : 'text-[#EF4444]'
              }`}
            >
              {formatCurrency(transaction.amount, currency, { explicitType: transaction.type })}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {transaction.type === 'income' ? 'Income' : 'Expense'}
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/10 border-t border-b border-slate-100 dark:border-white/10 text-sm">
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Category</span>
              <span className="font-semibold">{categoryLabel}</span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Date &amp; Time</span>
              <span className="font-semibold">{formatReadableDateTime(transaction.date)}</span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Payment Method</span>
              <span className="font-semibold">{paymentLabel}</span>
            </div>
            {transaction.note && (
              <div className="py-3 space-y-1">
                <div className="text-slate-500 dark:text-slate-400 text-xs">Notes</div>
                <p className="text-sm text-[#14213D] dark:text-[#F8FAFC]">{transaction.note}</p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="flex-1 min-h-[44px] px-4 rounded-xl border border-red-200 dark:border-red-500/30 text-sm font-semibold text-[#EF4444] flex items-center justify-center gap-1.5 hover:bg-red-50 dark:hover:bg-red-500/10"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete</span>
            </button>
            <button
              type="button"
              onClick={onEdit}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#2563EB] text-white text-sm font-semibold flex items-center justify-center gap-1.5 hover:opacity-95"
            >
              <Pencil className="w-4 h-4" />
              <span>Edit</span>
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={showDeleteConfirm}
        title="Delete this transaction?"
        description="Deleting this transaction will immediately update your balance and reports."
        onConfirm={() => {
          setShowDeleteConfirm(false);
          onDelete();
        }}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </>
  );
};
