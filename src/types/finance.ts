export type TransactionType = 'expense' | 'income';

export type ExpenseCategory =
  | 'foodAndDining'
  | 'transportation'
  | 'shopping'
  | 'education'
  | 'entertainment'
  | 'healthcare'
  | 'billsAndUtilities'
  | 'travel'
  | 'personalCare'
  | 'otherExpense';

export type IncomeCategory =
  | 'salary'
  | 'freelancing'
  | 'business'
  | 'investments'
  | 'gifts'
  | 'otherIncome';

export type TransactionCategory = ExpenseCategory | IncomeCategory;

export type PaymentMethod =
  | 'cash'
  | 'bankTransfer'
  | 'debitCard'
  | 'creditCard'
  | 'digitalWallet';

export type CurrencyCode = 'USD' | 'GBP' | 'EUR' | 'PKR' | 'AUD' | 'CAD';

export type AppTheme = 'system' | 'light' | 'dark';

export type TransactionSortOrder =
  | 'newestFirst'
  | 'oldestFirst'
  | 'highestAmount'
  | 'lowestAmount';

export type TransactionDateFilter =
  | 'all'
  | 'selectedMonth'
  | 'last30Days'
  | 'customRange';

export type AppTab = 'home' | 'transactions' | 'analytics' | 'budgets' | 'profile';

export interface CategoryMeta {
  id: TransactionCategory;
  type: TransactionType;
  label: string;
  color: string;
}

export const CATEGORIES: Record<TransactionCategory, CategoryMeta> = {
  foodAndDining: { id: 'foodAndDining', type: 'expense', label: 'Food & Dining', color: '#EA580C' },
  transportation: { id: 'transportation', type: 'expense', label: 'Transportation', color: '#2563EB' },
  shopping: { id: 'shopping', type: 'expense', label: 'Shopping', color: '#DB2777' },
  education: { id: 'education', type: 'expense', label: 'Education', color: '#7C3AED' },
  entertainment: { id: 'entertainment', type: 'expense', label: 'Entertainment', color: '#9333EA' },
  healthcare: { id: 'healthcare', type: 'expense', label: 'Healthcare', color: '#EF4444' },
  billsAndUtilities: { id: 'billsAndUtilities', type: 'expense', label: 'Bills & Utilities', color: '#D97706' },
  travel: { id: 'travel', type: 'expense', label: 'Travel', color: '#0891B2' },
  personalCare: { id: 'personalCare', type: 'expense', label: 'Personal Care', color: '#0D9488' },
  otherExpense: { id: 'otherExpense', type: 'expense', label: 'Other', color: '#64748B' },
  salary: { id: 'salary', type: 'income', label: 'Salary', color: '#16A34A' },
  freelancing: { id: 'freelancing', type: 'income', label: 'Freelancing', color: '#2563EB' },
  business: { id: 'business', type: 'income', label: 'Business', color: '#14213D' },
  investments: { id: 'investments', type: 'income', label: 'Investments', color: '#059669' },
  gifts: { id: 'gifts', type: 'income', label: 'Gifts', color: '#E11D48' },
  otherIncome: { id: 'otherIncome', type: 'income', label: 'Other', color: '#475569' },
};

export const EXPENSE_CATEGORIES: CategoryMeta[] = Object.values(CATEGORIES).filter(
  (c) => c.type === 'expense',
);

export const INCOME_CATEGORIES: CategoryMeta[] = Object.values(CATEGORIES).filter(
  (c) => c.type === 'income',
);

export const PAYMENT_METHODS: { id: PaymentMethod; label: string }[] = [
  { id: 'cash', label: 'Cash' },
  { id: 'bankTransfer', label: 'Bank Transfer' },
  { id: 'debitCard', label: 'Debit Card' },
  { id: 'creditCard', label: 'Credit Card' },
  { id: 'digitalWallet', label: 'Digital Wallet' },
];

export interface CurrencyOptionMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
  fullName: string;
  spaceAfterSymbol?: boolean;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyOptionMeta> = {
  USD: { code: 'USD', symbol: '$', label: 'USD ($)', fullName: 'US Dollar' },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP (£)', fullName: 'British Pound' },
  EUR: { code: 'EUR', symbol: '€', label: 'EUR (€)', fullName: 'Euro' },
  PKR: { code: 'PKR', symbol: 'Rs.', label: 'PKR (Rs.)', fullName: 'Pakistani Rupee', spaceAfterSymbol: true },
  AUD: { code: 'AUD', symbol: 'A$', label: 'AUD (A$)', fullName: 'Australian Dollar' },
  CAD: { code: 'CAD', symbol: 'C$', label: 'CAD (C$)', fullName: 'Canadian Dollar' },
};

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: TransactionCategory;
  date: string; // ISO string
  paymentMethod: PaymentMethod;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  /** null = Overall Monthly Budget; non-null = category-specific monthly budget */
  category: TransactionCategory | null;
  budgetAmount: number;
  month: string; // "yyyy-MM"
  createdAt: string;
}

export interface SavingsGoal {
  id: string;
  goalTitle: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // "yyyy-MM-dd"
  createdAt: string;
}

export interface UserSettings {
  name: string;
  currency: CurrencyCode;
  theme: AppTheme;
  startingBalance: number;
  hasCompletedOnboarding: boolean;
  notificationsEnabled: boolean;
  dailyReminderEnabled: boolean;
  dailyReminderTime: string; // "HH:mm"
  budgetAlertsEnabled: boolean;
  goalRemindersEnabled: boolean;
}

export const DEFAULT_SETTINGS: UserSettings = {
  name: '',
  currency: 'USD',
  theme: 'system',
  startingBalance: 0,
  hasCompletedOnboarding: false,
  notificationsEnabled: false,
  dailyReminderEnabled: false,
  dailyReminderTime: '20:00',
  budgetAlertsEnabled: true,
  goalRemindersEnabled: false,
};
