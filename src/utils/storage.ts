import { Budget, DEFAULT_SETTINGS, SavingsGoal, Transaction, UserSettings } from '../types/finance';

const KEYS = {
  transactions: 'spendwise_transactions_v1',
  budgets: 'spendwise_budgets_v1',
  goals: 'spendwise_goals_v1',
  settings: 'spendwise_settings_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or private browsing guard
  }
}

export function loadTransactions(): Transaction[] {
  return safeRead<Transaction[]>(KEYS.transactions, []);
}

export function saveTransactions(transactions: Transaction[]): void {
  safeWrite(KEYS.transactions, transactions);
}

export function loadBudgets(): Budget[] {
  return safeRead<Budget[]>(KEYS.budgets, []);
}

export function saveBudgets(budgets: Budget[]): void {
  safeWrite(KEYS.budgets, budgets);
}

export function loadSavingsGoals(): SavingsGoal[] {
  return safeRead<SavingsGoal[]>(KEYS.goals, []);
}

export function saveSavingsGoals(goals: SavingsGoal[]): void {
  safeWrite(KEYS.goals, goals);
}

export function loadUserSettings(): UserSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...safeRead<Partial<UserSettings>>(KEYS.settings, {}),
  };
}

export function saveUserSettings(settings: UserSettings): void {
  safeWrite(KEYS.settings, settings);
}

export function clearAllStoredFinanceData(currentSettings: UserSettings): UserSettings {
  saveTransactions([]);
  saveBudgets([]);
  saveSavingsGoals([]);
  const updated: UserSettings = { ...currentSettings, startingBalance: 0 };
  saveUserSettings(updated);
  return updated;
}
