import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  PiggyBank,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import {
  Budget,
  CATEGORIES,
  CURRENCIES,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  SavingsGoal,
  Transaction,
  TransactionCategory,
} from '../types/finance';
import { editableAmountString, formatCurrency, parseDecimalInput } from '../utils/currency';
import { formatFullDate, formatMonthTitle } from '../utils/date';
import { evaluateBudget, savingsProgress } from '../utils/financialCalculator';
import { CategoryIcon } from '../components/CategoryIcon';
import { ConfirmModal } from '../components/ConfirmModal';
import { MonthSelector } from '../components/MonthSelector';

interface BudgetsViewProps {
  budgets: Budget[];
  goals: SavingsGoal[];
  transactions: Transaction[];
  currency: CurrencyCode;
  selectedMonth: string;
  onChangeMonth: (nextMonth: string) => void;
  onSaveBudget: (data: {
    id?: string;
    category: TransactionCategory | null;
    budgetAmount: number;
    month: string;
  }) => void;
  onDeleteBudget: (id: string) => void;
  onSaveGoal: (data: {
    id?: string;
    goalTitle: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
  }) => void;
  onDeleteGoal: (id: string) => void;
  onContributeGoal: (goalId: string, amount: number) => void;
}

export const BudgetsView: React.FC<BudgetsViewProps> = ({
  budgets,
  goals,
  transactions,
  currency,
  selectedMonth,
  onChangeMonth,
  onSaveBudget,
  onDeleteBudget,
  onSaveGoal,
  onDeleteGoal,
  onContributeGoal,
}) => {
  // Budget modal state
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [budgetScope, setBudgetScope] = useState<'overall' | 'category'>('overall');
  const [budgetCategory, setBudgetCategory] = useState<TransactionCategory>('foodAndDining');
  const [budgetAmountText, setBudgetAmountText] = useState('');
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [deleteBudgetTarget, setDeleteBudgetTarget] = useState<Budget | null>(null);

  // Goal modal state
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTargetText, setGoalTargetText] = useState('');
  const [goalCurrentText, setGoalCurrentText] = useState('');
  const [goalDate, setGoalDate] = useState('');
  const [goalError, setGoalError] = useState<string | null>(null);
  const [deleteGoalTarget, setDeleteGoalTarget] = useState<SavingsGoal | null>(null);

  // Contribute modal state
  const [contributeGoal, setContributeGoal] = useState<SavingsGoal | null>(null);
  const [contributeText, setContributeText] = useState('');
  const [contributeError, setContributeError] = useState<string | null>(null);

  const monthBudgets = useMemo(
    () => budgets.filter((b) => b.month === selectedMonth),
    [budgets, selectedMonth],
  );

  const overallBudget = useMemo(
    () => monthBudgets.find((b) => b.category === null) ?? null,
    [monthBudgets],
  );

  const categoryBudgets = useMemo(
    () => monthBudgets.filter((b) => b.category !== null),
    [monthBudgets],
  );

  const overallStatus = useMemo(
    () => (overallBudget ? evaluateBudget(overallBudget, transactions) : null),
    [overallBudget, transactions],
  );

  const openAddBudget = (forceScope?: 'overall' | 'category') => {
    const scope = forceScope ?? (overallBudget ? 'category' : 'overall');
    setEditingBudget(null);
    setBudgetScope(scope);
    const existingCats = new Set(categoryBudgets.map((b) => b.category));
    const firstUnused = EXPENSE_CATEGORIES.find((c) => !existingCats.has(c.id)) ?? EXPENSE_CATEGORIES[0];
    setBudgetCategory(firstUnused.id);
    setBudgetAmountText('');
    setBudgetError(null);
    setBudgetModalOpen(true);
  };

  const openEditBudget = (b: Budget) => {
    setEditingBudget(b);
    setBudgetScope(b.category === null ? 'overall' : 'category');
    setBudgetCategory(b.category ?? 'foodAndDining');
    setBudgetAmountText(editableAmountString(b.budgetAmount));
    setBudgetError(null);
    setBudgetModalOpen(true);
  };

  const handleSubmitBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseDecimalInput(budgetAmountText);
    if (parsed === null || parsed <= 0) {
      setBudgetError('Budget amount must be greater than zero.');
      return;
    }
    const chosenCat = budgetScope === 'overall' ? null : budgetCategory;
    const duplicate = monthBudgets.find(
      (b) => b.category === chosenCat && b.id !== editingBudget?.id,
    );
    if (duplicate) {
      setBudgetError(
        chosenCat === null
          ? 'An overall monthly budget already exists for this month.'
          : `A budget for ${CATEGORIES[chosenCat].label} already exists for this month.`,
      );
      return;
    }

    onSaveBudget({
      id: editingBudget?.id,
      category: chosenCat,
      budgetAmount: parsed,
      month: editingBudget?.month ?? selectedMonth,
    });
    setBudgetModalOpen(false);
  };

  const openAddGoal = () => {
    setEditingGoal(null);
    setGoalTitle('');
    setGoalTargetText('');
    setGoalCurrentText('0');
    const future = new Date();
    future.setMonth(future.getMonth() + 6);
    setGoalDate(future.toISOString().slice(0, 10));
    setGoalError(null);
    setGoalModalOpen(true);
  };

  const openEditGoal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setGoalTitle(goal.goalTitle);
    setGoalTargetText(editableAmountString(goal.targetAmount));
    setGoalCurrentText(editableAmountString(goal.currentAmount) || '0');
    setGoalDate(goal.targetDate);
    setGoalError(null);
    setGoalModalOpen(true);
  };

  const handleSubmitGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = goalTitle.trim();
    const targetAmt = parseDecimalInput(goalTargetText);
    const currentAmt = parseDecimalInput(goalCurrentText || '0');

    if (!trimmed) {
      setGoalError('Please enter a goal title.');
      return;
    }
    if (targetAmt === null || targetAmt <= 0) {
      setGoalError('Target amount must be greater than zero.');
      return;
    }
    if (currentAmt === null || currentAmt < 0) {
      setGoalError('Current saved amount cannot be negative.');
      return;
    }
    if (!goalDate) {
      setGoalError('Please pick a target date.');
      return;
    }

    onSaveGoal({
      id: editingGoal?.id,
      goalTitle: trimmed,
      targetAmount: targetAmt,
      currentAmount: currentAmt,
      targetDate: goalDate,
    });
    setGoalModalOpen(false);
  };

  const handleSubmitContribute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contributeGoal) return;
    const amt = parseDecimalInput(contributeText);
    if (amt === null || amt <= 0) {
      setContributeError('Contribution must be greater than zero.');
      return;
    }
    onContributeGoal(contributeGoal.id, amt);
    setContributeGoal(null);
    setContributeText('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14213D] dark:text-[#F8FAFC]">
            Budgets &amp; Goals
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage limits for {formatMonthTitle(selectedMonth)} and long-term savings
          </p>
        </div>

        <div className="sm:w-72">
          <MonthSelector selectedMonth={selectedMonth} onChange={onChangeMonth} />
        </div>
      </div>

      {/* Budgets Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[#14213D] dark:text-[#F8FAFC]">
            Monthly Budgets
          </h2>
          <button
            type="button"
            onClick={() => openAddBudget()}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Budget</span>
          </button>
        </div>

        {/* Overall Monthly Budget Card */}
        {overallStatus ? (
          <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Overall Monthly Budget · {formatMonthTitle(selectedMonth)}
                </div>
                <div className="mt-1 font-num text-xl font-bold text-[#14213D] dark:text-[#F8FAFC]">
                  {formatCurrency(overallStatus.spent, currency)} of{' '}
                  {formatCurrency(overallStatus.budget.budgetAmount, currency)}
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEditBudget(overallStatus.budget)}
                  aria-label="Edit overall budget"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteBudgetTarget(overallStatus.budget)}
                  aria-label="Delete overall budget"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#EF4444] hover:bg-red-50 dark:hover:bg-red-500/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, overallStatus.utilizationPercentage)}%`,
                  backgroundColor: overallStatus.isExceeded
                    ? '#EF4444'
                    : overallStatus.isApproachingLimit
                      ? '#D97706'
                      : '#16A34A',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span
                className={`font-num font-semibold ${
                  overallStatus.isExceeded
                    ? 'text-[#EF4444]'
                    : overallStatus.isApproachingLimit
                      ? 'text-[#D97706]'
                      : 'text-[#16A34A]'
                }`}
              >
                {overallStatus.remaining >= 0
                  ? `${formatCurrency(overallStatus.remaining, currency)} remaining`
                  : `${formatCurrency(Math.abs(overallStatus.remaining), currency)} over limit`}
              </span>
              <span className="font-num text-slate-500 dark:text-slate-400">
                {overallStatus.utilizationPercentage.toFixed(1)}% utilized
              </span>
            </div>

            {(overallStatus.isExceeded || overallStatus.isApproachingLimit) && (
              <div
                className={`flex items-center gap-2 text-xs font-semibold ${
                  overallStatus.isExceeded ? 'text-[#EF4444]' : 'text-[#D97706]'
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {overallStatus.isExceeded
                    ? 'Monthly overall spending limit exceeded.'
                    : 'Approaching overall monthly budget limit.'}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[#14213D] dark:text-[#F8FAFC]">
                No overall budget set for {formatMonthTitle(selectedMonth)}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Create an overall spending cap to monitor total monthly expenses.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAddBudget('overall')}
              className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/10 shrink-0"
            >
              Set Overall Budget
            </button>
          </div>
        )}

        {/* Category Budgets List */}
        {categoryBudgets.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {categoryBudgets.map((b) => {
              const st = evaluateBudget(b, transactions);
              const cat = b.category ? CATEGORIES[b.category] : null;
              const barColor = st.isExceeded
                ? '#EF4444'
                : st.isApproachingLimit
                  ? '#D97706'
                  : '#16A34A';

              return (
                <div
                  key={b.id}
                  className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      {b.category && <CategoryIcon category={b.category} size="sm" />}
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#14213D] dark:text-[#F8FAFC] truncate">
                          {cat?.label ?? 'Category'}
                        </div>
                        <div className="font-num text-xs text-slate-500 dark:text-slate-400">
                          {formatCurrency(st.spent, currency)} of {formatCurrency(b.budgetAmount, currency)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditBudget(b)}
                        aria-label={`Edit ${cat?.label ?? 'category'} budget`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteBudgetTarget(b)}
                        aria-label={`Delete ${cat?.label ?? 'category'} budget`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#EF4444] hover:bg-red-50 dark:hover:bg-red-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, st.utilizationPercentage)}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className="font-num font-semibold"
                      style={{ color: barColor }}
                    >
                      {st.remaining >= 0
                        ? `${formatCurrency(st.remaining, currency)} left`
                        : `${formatCurrency(Math.abs(st.remaining), currency)} over`}
                    </span>
                    <span className="font-num text-slate-500 dark:text-slate-400">
                      {st.utilizationPercentage.toFixed(1)}%
                    </span>
                  </div>

                  {(st.isExceeded || st.isApproachingLimit) && (
                    <div
                      className="flex items-center gap-1.5 text-xs font-semibold"
                      style={{ color: barColor }}
                    >
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {st.isExceeded ? 'Budget exceeded' : 'Approaching limit (80%+)'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-6 text-center space-y-2">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              No category budgets for {formatMonthTitle(selectedMonth)}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add budgets for categories like Food &amp; Dining or Shopping to track category limits.
            </p>
          </div>
        )}
      </section>

      {/* Savings Goals Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[#14213D] dark:text-[#F8FAFC]">
            Savings Goals
          </h2>
          <button
            type="button"
            onClick={openAddGoal}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#14213D] dark:bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95"
          >
            <Plus className="w-4 h-4" />
            <span>New Goal</span>
          </button>
        </div>

        {goals.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {goals.map((goal) => {
              const pct = savingsProgress(goal.currentAmount, goal.targetAmount);
              const isCompleted = goal.currentAmount >= goal.targetAmount;

              return (
                <div
                  key={goal.id}
                  className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isCompleted
                            ? 'bg-emerald-500/15 text-[#16A34A]'
                            : 'bg-[#2563EB]/10 text-[#2563EB]'
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : (
                          <Target className="w-5 h-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#14213D] dark:text-[#F8FAFC] truncate">
                          {goal.goalTitle}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          Target {formatFullDate(`${goal.targetDate}T12:00:00`)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditGoal(goal)}
                        aria-label={`Edit ${goal.goalTitle}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteGoalTarget(goal)}
                        aria-label={`Delete ${goal.goalTitle}`}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#EF4444] hover:bg-red-50 dark:hover:bg-red-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isCompleted ? '#16A34A' : '#2563EB',
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-num font-semibold text-[#14213D] dark:text-[#F8FAFC]">
                      {formatCurrency(goal.currentAmount, currency)} /{' '}
                      {formatCurrency(goal.targetAmount, currency)}
                    </span>
                    <span
                      className={`font-num font-semibold ${
                        isCompleted ? 'text-[#16A34A]' : 'text-[#2563EB]'
                      }`}
                    >
                      {pct.toFixed(1)}%
                    </span>
                  </div>

                  {!isCompleted && (
                    <button
                      type="button"
                      onClick={() => {
                        setContributeGoal(goal);
                        setContributeText('');
                        setContributeError(null);
                      }}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#2563EB] flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-white/10"
                    >
                      <PiggyBank className="w-4 h-4" />
                      <span>Add Savings Contribution</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              No savings goals created yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Create a goal for an emergency fund, travel, or major purchase and log contributions over time.
            </p>
            <button
              type="button"
              onClick={openAddGoal}
              className="min-h-[44px] px-5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:opacity-95"
            >
              Create First Goal
            </button>
          </div>
        )}
      </section>

      {/* Budget Modal */}
      {budgetModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingBudget ? 'Edit Budget' : 'New Budget'}
        >
          <form
            onSubmit={handleSubmitBudget}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#192234] border border-slate-200 dark:border-white/10 p-6 space-y-4 shadow-xl"
          >
            <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                {editingBudget ? 'Edit Budget' : 'Create Monthly Budget'}
              </h3>
              <button
                type="button"
                onClick={() => setBudgetModalOpen(false)}
                aria-label="Close"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!editingBudget && (
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-[#101827] rounded-xl">
                {(['overall', 'category'] as const).map((scope) => (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => {
                      setBudgetScope(scope);
                      setBudgetError(null);
                    }}
                    className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                      budgetScope === scope
                        ? 'bg-white dark:bg-[#192234] text-[#14213D] dark:text-[#F8FAFC] shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {scope === 'overall' ? 'Overall Monthly' : 'By Category'}
                  </button>
                ))}
              </div>
            )}

            {budgetScope === 'category' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Expense Category
                </label>
                <select
                  value={budgetCategory}
                  onChange={(e) => {
                    setBudgetCategory(e.target.value as TransactionCategory);
                    setBudgetError(null);
                  }}
                  disabled={Boolean(editingBudget)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB] disabled:opacity-60"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Monthly Limit ({formatMonthTitle(editingBudget?.month ?? selectedMonth)})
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
                  value={budgetAmountText}
                  onChange={(e) => {
                    setBudgetAmountText(e.target.value);
                    setBudgetError(null);
                  }}
                  placeholder="0.00"
                  required
                  className="w-full bg-transparent text-base font-num font-semibold outline-none"
                />
              </div>
            </div>

            {budgetError && (
              <p className="text-xs font-medium text-[#EF4444]" role="alert">
                {budgetError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:opacity-95"
            >
              Save Budget
            </button>
          </form>
        </div>
      )}

      {/* Savings Goal Modal */}
      {goalModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingGoal ? 'Edit Savings Goal' : 'New Savings Goal'}
        >
          <form
            onSubmit={handleSubmitGoal}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#192234] border border-slate-200 dark:border-white/10 p-6 space-y-4 shadow-xl"
          >
            <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                {editingGoal ? 'Edit Savings Goal' : 'New Savings Goal'}
              </h3>
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                aria-label="Close"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Goal Title
              </label>
              <input
                type="text"
                value={goalTitle}
                onChange={(e) => {
                  setGoalTitle(e.target.value);
                  setGoalError(null);
                }}
                placeholder="e.g., Emergency Fund"
                required
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Target Amount
                </label>
                <div className="flex items-center min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 focus-within:border-[#2563EB]">
                  <span className="text-sm font-semibold text-slate-500 mr-1.5">
                    {CURRENCIES[currency].symbol}
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0.01"
                    value={goalTargetText}
                    onChange={(e) => {
                      setGoalTargetText(e.target.value);
                      setGoalError(null);
                    }}
                    placeholder="0.00"
                    required
                    className="w-full bg-transparent text-sm font-num font-semibold outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Current Saved
                </label>
                <div className="flex items-center min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 focus-within:border-[#2563EB]">
                  <span className="text-sm font-semibold text-slate-500 mr-1.5">
                    {CURRENCIES[currency].symbol}
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    value={goalCurrentText}
                    onChange={(e) => {
                      setGoalCurrentText(e.target.value);
                      setGoalError(null);
                    }}
                    placeholder="0.00"
                    className="w-full bg-transparent text-sm font-num font-semibold outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Target Date
              </label>
              <input
                type="date"
                value={goalDate}
                onChange={(e) => setGoalDate(e.target.value)}
                required
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
              />
            </div>

            {goalError && (
              <p className="text-xs font-medium text-[#EF4444]" role="alert">
                {goalError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:opacity-95"
            >
              Save Goal
            </button>
          </form>
        </div>
      )}

      {/* Contribution Modal */}
      {contributeGoal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Add Savings to ${contributeGoal.goalTitle}`}
        >
          <form
            onSubmit={handleSubmitContribute}
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#192234] border border-slate-200 dark:border-white/10 p-6 space-y-4 shadow-xl"
          >
            <div className="w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold truncate">
                Contribute to {contributeGoal.goalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setContributeGoal(null)}
                aria-label="Close"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Contribution Amount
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
                  value={contributeText}
                  onChange={(e) => {
                    setContributeText(e.target.value);
                    setContributeError(null);
                  }}
                  placeholder="0.00"
                  required
                  className="w-full bg-transparent text-base font-num font-semibold outline-none"
                />
              </div>
            </div>

            {contributeError && (
              <p className="text-xs font-medium text-[#EF4444]" role="alert">
                {contributeError}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-[#16A34A] text-white text-sm font-semibold hover:opacity-95"
            >
              Add Savings
            </button>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteBudgetTarget)}
        title="Delete this budget?"
        description="This monthly budget limit will be removed. Your recorded transactions will not be deleted."
        onConfirm={() => {
          if (deleteBudgetTarget) onDeleteBudget(deleteBudgetTarget.id);
          setDeleteBudgetTarget(null);
        }}
        onCancel={() => setDeleteBudgetTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteGoalTarget)}
        title="Delete this savings goal?"
        description="This goal and its saved progress record will be permanently removed."
        onConfirm={() => {
          if (deleteGoalTarget) onDeleteGoal(deleteGoalTarget.id);
          setDeleteGoalTarget(null);
        }}
        onCancel={() => setDeleteGoalTarget(null)}
      />
    </div>
  );
};
