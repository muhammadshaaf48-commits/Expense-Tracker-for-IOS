import { Budget, SavingsGoal, Transaction } from '../types/finance';
import { getCurrentMonthKey, parseMonthKey } from './date';

function makeDateISO(monthsAgo: number, day: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1, 12, 0, 0);
  const maxDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(Math.max(1, day), maxDay));
  return target.toISOString();
}

function makeFutureDate(monthsAhead: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + monthsAhead);
  return d.toISOString().slice(0, 10);
}

export function buildDemoDataset(): {
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  suggestedStartingBalance: number;
} {
  const nowISO = new Date().toISOString();
  const currentMonth = getCurrentMonthKey();
  parseMonthKey(currentMonth);

  const transactions: Transaction[] = [
    // Current month
    {
      id: crypto.randomUUID(),
      title: 'Monthly Salary',
      amount: 4800,
      type: 'income',
      category: 'salary',
      date: makeDateISO(0, 1),
      paymentMethod: 'bankTransfer',
      note: 'Primary paycheck',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'UI Design Retainer',
      amount: 950,
      type: 'income',
      category: 'freelancing',
      date: makeDateISO(0, 6),
      paymentMethod: 'bankTransfer',
      note: 'Client sprint',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Apartment Rent & Utilities',
      amount: 1450,
      type: 'expense',
      category: 'billsAndUtilities',
      date: makeDateISO(0, 2),
      paymentMethod: 'bankTransfer',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Whole Foods Market',
      amount: 148.6,
      type: 'expense',
      category: 'foodAndDining',
      date: makeDateISO(0, 4),
      paymentMethod: 'creditCard',
      note: 'Weekly groceries',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Metro Transit Pass',
      amount: 76,
      type: 'expense',
      category: 'transportation',
      date: makeDateISO(0, 5),
      paymentMethod: 'digitalWallet',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Running Shoes',
      amount: 135,
      type: 'expense',
      category: 'shopping',
      date: makeDateISO(0, 8),
      paymentMethod: 'debitCard',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Coffee & Lunch',
      amount: 34.5,
      type: 'expense',
      category: 'foodAndDining',
      date: makeDateISO(0, 10),
      paymentMethod: 'digitalWallet',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Online Web Course',
      amount: 89,
      type: 'expense',
      category: 'education',
      date: makeDateISO(0, 11),
      paymentMethod: 'creditCard',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Pharmacy & Checkup',
      amount: 62,
      type: 'expense',
      category: 'healthcare',
      date: makeDateISO(0, 12),
      paymentMethod: 'debitCard',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },

    // 1 month ago
    {
      id: crypto.randomUUID(),
      title: 'Monthly Salary',
      amount: 4800,
      type: 'income',
      category: 'salary',
      date: makeDateISO(1, 1),
      paymentMethod: 'bankTransfer',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Dividend Payout',
      amount: 210,
      type: 'income',
      category: 'investments',
      date: makeDateISO(1, 14),
      paymentMethod: 'bankTransfer',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Apartment Rent & Utilities',
      amount: 1420,
      type: 'expense',
      category: 'billsAndUtilities',
      date: makeDateISO(1, 2),
      paymentMethod: 'bankTransfer',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Groceries & Dining',
      amount: 420,
      type: 'expense',
      category: 'foodAndDining',
      date: makeDateISO(1, 15),
      paymentMethod: 'creditCard',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Weekend Rail Trip',
      amount: 240,
      type: 'expense',
      category: 'travel',
      date: makeDateISO(1, 20),
      paymentMethod: 'creditCard',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Cinema & Streaming',
      amount: 75,
      type: 'expense',
      category: 'entertainment',
      date: makeDateISO(1, 22),
      paymentMethod: 'digitalWallet',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },

    // 2 months ago
    {
      id: crypto.randomUUID(),
      title: 'Monthly Salary',
      amount: 4650,
      type: 'income',
      category: 'salary',
      date: makeDateISO(2, 1),
      paymentMethod: 'bankTransfer',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Apartment Rent & Utilities',
      amount: 1410,
      type: 'expense',
      category: 'billsAndUtilities',
      date: makeDateISO(2, 2),
      paymentMethod: 'bankTransfer',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Groceries & Restaurants',
      amount: 390,
      type: 'expense',
      category: 'foodAndDining',
      date: makeDateISO(2, 12),
      paymentMethod: 'debitCard',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Fuel & Rideshare',
      amount: 145,
      type: 'expense',
      category: 'transportation',
      date: makeDateISO(2, 18),
      paymentMethod: 'digitalWallet',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },

    // 3 months ago
    {
      id: crypto.randomUUID(),
      title: 'Monthly Salary',
      amount: 4650,
      type: 'income',
      category: 'salary',
      date: makeDateISO(3, 1),
      paymentMethod: 'bankTransfer',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Rent & Electricity',
      amount: 1395,
      type: 'expense',
      category: 'billsAndUtilities',
      date: makeDateISO(3, 2),
      paymentMethod: 'bankTransfer',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      title: 'Wardrobe Refresh',
      amount: 310,
      type: 'expense',
      category: 'shopping',
      date: makeDateISO(3, 16),
      paymentMethod: 'creditCard',
      note: '',
      createdAt: nowISO,
      updatedAt: nowISO,
    },
  ];

  const budgets: Budget[] = [
    { id: crypto.randomUUID(), category: null, budgetAmount: 2800, month: currentMonth, createdAt: nowISO },
    { id: crypto.randomUUID(), category: 'foodAndDining', budgetAmount: 450, month: currentMonth, createdAt: nowISO },
    { id: crypto.randomUUID(), category: 'billsAndUtilities', budgetAmount: 1500, month: currentMonth, createdAt: nowISO },
    { id: crypto.randomUUID(), category: 'shopping', budgetAmount: 250, month: currentMonth, createdAt: nowISO },
    { id: crypto.randomUUID(), category: 'transportation', budgetAmount: 150, month: currentMonth, createdAt: nowISO },
  ];

  const goals: SavingsGoal[] = [
    {
      id: crypto.randomUUID(),
      goalTitle: 'New Laptop',
      targetAmount: 1200,
      currentAmount: 450,
      targetDate: makeFutureDate(5),
      createdAt: nowISO,
    },
    {
      id: crypto.randomUUID(),
      goalTitle: 'Emergency Fund',
      targetAmount: 10000,
      currentAmount: 6400,
      targetDate: makeFutureDate(12),
      createdAt: nowISO,
    },
  ];

  return {
    transactions,
    budgets,
    goals,
    suggestedStartingBalance: 2500,
  };
}
