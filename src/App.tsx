/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Home,
  PieChart,
  Plus,
  User,
  Wallet,
} from 'lucide-react';
import {
  AppTab,
  Budget,
  PaymentMethod,
  SavingsGoal,
  Transaction,
  TransactionCategory,
  TransactionType,
  UserSettings,
} from './types/finance';
import { getCurrentMonthKey } from './utils/date';
import { buildDemoDataset } from './utils/demoData';
import { generateId } from './utils/id';
import { evaluateBudgetNotifications } from './utils/notifications';
import {
  clearAllStoredFinanceData,
  loadBudgets,
  loadSavingsGoals,
  loadTransactions,
  loadUserSettings,
  saveBudgets,
  saveSavingsGoals,
  saveTransactions,
  saveUserSettings,
} from './utils/storage';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { OnboardingFlow, SplashScreen } from './components/SplashAndOnboarding';
import {
  TransactionDetailModal,
  TransactionFormModal,
} from './components/TransactionModals';
import { AnalyticsView } from './views/AnalyticsView';
import { BudgetsView } from './views/BudgetsView';
import { HomeView } from './views/HomeView';
import { ProfileView } from './views/ProfileView';
import { TransactionsView } from './views/TransactionsView';

const NAV_ITEMS: { id: AppTab; label: string; Icon: typeof Home }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'transactions', label: 'Transactions', Icon: ArrowLeftRight },
  { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
  { id: 'budgets', label: 'Budgets', Icon: PieChart },
  { id: 'profile', label: 'Profile', Icon: User },
];

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadTransactions());
  const [budgets, setBudgets] = useState<Budget[]>(() => loadBudgets());
  const [goals, setGoals] = useState<SavingsGoal[]>(() => loadSavingsGoals());
  const [settings, setSettings] = useState<UserSettings>(() => loadUserSettings());

  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonthKey());
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    return true;
  });

  // Modals & transient banner
  const [formModalState, setFormModalState] = useState<{
    open: boolean;
    initialType: TransactionType;
    editing: Transaction | null;
  }>({ open: false, initialType: 'expense', editing: null });
  const [detailTransaction, setDetailTransaction] = useState<Transaction | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!showSplash) return;
    const timer = window.setTimeout(() => setShowSplash(false), 550);
    return () => window.clearTimeout(timer);
  }, [showSplash]);

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const useDark =
        settings.theme === 'dark' || (settings.theme === 'system' && mq.matches);
      root.classList.toggle('dark', useDark);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', useDark ? '#101827' : '#14213D');
      }
    };

    applyTheme();
    mq.addEventListener('change', applyTheme);
    return () => mq.removeEventListener('change', applyTheme);
  }, [settings.theme]);

  // Persist changes to localStorage
  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    saveBudgets(budgets);
  }, [budgets]);

  useEffect(() => {
    saveSavingsGoals(goals);
  }, [goals]);

  useEffect(() => {
    saveUserSettings(settings);
  }, [settings]);

  const handleUpdateSettings = (patch: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleCompleteOnboarding = (params: {
    name: string;
    currency: UserSettings['currency'];
    startingBalance: number;
    loadDemoData: boolean;
  }) => {
    if (params.loadDemoData) {
      const demo = buildDemoDataset();
      setTransactions(demo.transactions);
      setBudgets(demo.budgets);
      setGoals(demo.goals);
      setSettings((prev) => ({
        ...prev,
        name: params.name,
        currency: params.currency,
        startingBalance:
          params.startingBalance > 0 ? params.startingBalance : demo.suggestedStartingBalance,
        hasCompletedOnboarding: true,
      }));
    } else {
      setSettings((prev) => ({
        ...prev,
        name: params.name,
        currency: params.currency,
        startingBalance: params.startingBalance,
        hasCompletedOnboarding: true,
      }));
    }
  };

  const openAddTransaction = (initialType: TransactionType = 'expense') => {
    setFormModalState({ open: true, initialType, editing: null });
  };

  const handleSaveTransaction = (data: {
    title: string;
    amount: number;
    type: TransactionType;
    category: TransactionCategory;
    date: string;
    paymentMethod: PaymentMethod;
    note: string;
  }) => {
    const nowISO = new Date().toISOString();
    let nextTransactions: Transaction[];

    if (formModalState.editing) {
      const targetId = formModalState.editing.id;
      nextTransactions = transactions.map((tx) =>
        tx.id === targetId ? { ...tx, ...data, updatedAt: nowISO } : tx,
      );
      showToast('Transaction updated.');
    } else {
      const created: Transaction = {
        id: generateId(),
        ...data,
        createdAt: nowISO,
        updatedAt: nowISO,
      };
      nextTransactions = [created, ...transactions];
      showToast('Transaction saved.');
    }

    setTransactions(nextTransactions);
    setFormModalState({ open: false, initialType: 'expense', editing: null });

    if (data.type === 'expense') {
      const alerts = evaluateBudgetNotifications({
        budgets,
        transactions: nextTransactions,
        settings,
      });
      if (alerts.length > 0 && settings.budgetAlertsEnabled) {
        showToast(alerts[0]);
      }
    }
  };

  const handleDeleteTransaction = (tx: Transaction) => {
    setTransactions((prev) => prev.filter((item) => item.id !== tx.id));
    setDetailTransaction(null);
    setFormModalState({ open: false, initialType: 'expense', editing: null });
    showToast('Transaction deleted.');
  };

  const handleSaveBudget = (data: {
    id?: string;
    category: TransactionCategory | null;
    budgetAmount: number;
    month: string;
  }) => {
    if (data.id) {
      setBudgets((prev) =>
        prev.map((b) =>
          b.id === data.id
            ? { ...b, category: data.category, budgetAmount: data.budgetAmount }
            : b,
        ),
      );
      showToast('Budget updated.');
    } else {
      const created: Budget = {
        id: generateId(),
        category: data.category,
        budgetAmount: data.budgetAmount,
        month: data.month,
        createdAt: new Date().toISOString(),
      };
      setBudgets((prev) => [...prev, created]);
      showToast('Budget created.');
    }
  };

  const handleDeleteBudget = (id: string) => {
    setBudgets((prev) => prev.filter((b) => b.id !== id));
    showToast('Budget removed.');
  };

  const handleSaveGoal = (data: {
    id?: string;
    goalTitle: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
  }) => {
    if (data.id) {
      setGoals((prev) =>
        prev.map((g) =>
          g.id === data.id
            ? {
                ...g,
                goalTitle: data.goalTitle,
                targetAmount: data.targetAmount,
                currentAmount: data.currentAmount,
                targetDate: data.targetDate,
              }
            : g,
        ),
      );
      showToast('Savings goal updated.');
    } else {
      const created: SavingsGoal = {
        id: generateId(),
        goalTitle: data.goalTitle,
        targetAmount: data.targetAmount,
        currentAmount: data.currentAmount,
        targetDate: data.targetDate,
        createdAt: new Date().toISOString(),
      };
      setGoals((prev) => [...prev, created]);
      showToast('Savings goal created.');
    }
  };

  const handleDeleteGoal = (id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
    showToast('Savings goal deleted.');
  };

  const handleContributeGoal = (goalId: string, amount: number) => {
    setGoals((prev) =>
      prev.map((g) =>
        g.id === goalId
          ? { ...g, currentAmount: Math.round((g.currentAmount + amount) * 100) / 100 }
          : g,
      ),
    );
    showToast('Savings contribution recorded.');
  };

  const handleLoadDemoData = () => {
    const demo = buildDemoDataset();
    setTransactions(demo.transactions);
    setBudgets(demo.budgets);
    setGoals(demo.goals);
    setSettings((prev) => ({
      ...prev,
      startingBalance: demo.suggestedStartingBalance,
    }));
    setSelectedMonth(getCurrentMonthKey());
    showToast('Demo financial data loaded.');
  };

  const handleClearAllData = () => {
    const clearedSettings = clearAllStoredFinanceData(settings);
    setTransactions([]);
    setBudgets([]);
    setGoals([]);
    setSettings(clearedSettings);
    showToast('All financial data cleared.');
  };

  if (showSplash) {
    return <SplashScreen />;
  }

  if (!settings.hasCompletedOnboarding) {
    return (
      <OnboardingFlow
        initialCurrency={settings.currency}
        onComplete={handleCompleteOnboarding}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#101827] text-[#14213D] dark:text-[#F8FAFC] flex flex-col md:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:shrink-0 md:sticky md:top-0 md:h-screen bg-white dark:bg-[#192234] border-r border-slate-200/80 dark:border-white/10 p-4 justify-between">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2 pt-1">
            <div className="w-10 h-10 rounded-xl bg-[#14213D] dark:bg-[#2563EB] text-white flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display text-lg font-bold tracking-tight leading-none">
                SpendWise
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Personal Finance
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openAddTransaction('expense')}
            className="w-full min-h-[44px] px-4 rounded-xl bg-[#2563EB] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 active:scale-[0.99] transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Transaction</span>
          </button>

          <nav className="space-y-1" aria-label="Primary Navigation">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[#2563EB]/10 text-[#2563EB]'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-white/10">
          <PWAInstallButton variant="full" />
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="md:hidden sticky top-0 z-30 h-14 bg-[#F8FAFC]/90 dark:bg-[#101827]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-white/10 px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#14213D] dark:bg-[#2563EB] text-white flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4" />
          </div>
          <span className="font-display text-base font-bold tracking-tight whitespace-nowrap">
            SpendWise
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={() => openAddTransaction('expense')}
            aria-label="Add Transaction"
            className="min-h-[40px] px-3 rounded-xl bg-[#2563EB] text-white text-xs font-semibold inline-flex items-center gap-1 hover:opacity-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-5 pb-24 md:pb-10">
        <div className="max-w-5xl mx-auto">
          {activeTab === 'home' && (
            <HomeView
              transactions={transactions}
              settings={settings}
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              onQuickAdd={(type) => openAddTransaction(type)}
              onViewReports={() => setActiveTab('analytics')}
              onViewAllTransactions={() => setActiveTab('transactions')}
              onSelectTransaction={(tx) => setDetailTransaction(tx)}
            />
          )}

          {activeTab === 'transactions' && (
            <TransactionsView
              transactions={transactions}
              currency={settings.currency}
              selectedMonth={selectedMonth}
              onSelectTransaction={(tx) => setDetailTransaction(tx)}
              onAddTransaction={() => openAddTransaction('expense')}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              transactions={transactions}
              budgets={budgets}
              currency={settings.currency}
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              onAddTransaction={() => openAddTransaction('expense')}
            />
          )}

          {activeTab === 'budgets' && (
            <BudgetsView
              budgets={budgets}
              goals={goals}
              transactions={transactions}
              currency={settings.currency}
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              onSaveBudget={handleSaveBudget}
              onDeleteBudget={handleDeleteBudget}
              onSaveGoal={handleSaveGoal}
              onDeleteGoal={handleDeleteGoal}
              onContributeGoal={handleContributeGoal}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              settings={settings}
              transactions={transactions}
              budgets={budgets}
              goals={goals}
              selectedMonth={selectedMonth}
              onUpdateSettings={handleUpdateSettings}
              onLoadDemoData={handleLoadDemoData}
              onClearAllData={handleClearAllData}
              onNotifyToast={showToast}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed 5-Tab Bottom Bar */}
      <nav
        aria-label="Bottom Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#192234]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-white/10 pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'text-[#2563EB]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-full px-1">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Transient Toast Banner */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-xl bg-[#14213D] dark:bg-[#2563EB] text-white px-4 py-2.5 text-xs font-semibold shadow-lg max-w-xs"
        >
          {toastMessage}
        </div>
      )}

      <OfflineIndicator />

      {detailTransaction && (
        <TransactionDetailModal
          transaction={detailTransaction}
          currency={settings.currency}
          onClose={() => setDetailTransaction(null)}
          onEdit={() => {
            const target = detailTransaction;
            setDetailTransaction(null);
            setFormModalState({ open: true, initialType: target.type, editing: target });
          }}
          onDelete={() => handleDeleteTransaction(detailTransaction)}
        />
      )}

      {formModalState.open && (
        <TransactionFormModal
          currency={settings.currency}
          initialType={formModalState.initialType}
          existingTransaction={formModalState.editing}
          onClose={() =>
            setFormModalState({ open: false, initialType: 'expense', editing: null })
          }
          onSave={handleSaveTransaction}
          onDelete={handleDeleteTransaction}
        />
      )}
    </div>
  );
}
