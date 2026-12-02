import { Budget, CATEGORIES, Transaction, UserSettings } from '../types/finance';
import { formatCurrency } from './currency';
import { getCurrentMonthKey } from './date';
import { evaluateBudget } from './financialCalculator';

export function isBrowserNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestBrowserNotificationPermission(): Promise<boolean> {
  if (!isBrowserNotificationSupported()) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try {
    const result = await Notification.requestPermission();
    return result === 'granted';
  } catch {
    return false;
  }
}

export function showAppNotification(title: string, body: string): void {
  if (!isBrowserNotificationSupported() || Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
    });
  } catch {
    // Some Android WebViews require ServiceWorkerRegistration.showNotification
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => reg.showNotification(title, { body, icon: '/pwa-192x192.png' }))
        .catch(() => {});
    }
  }
}

export function evaluateBudgetNotifications(params: {
  budgets: Budget[];
  transactions: Transaction[];
  settings: UserSettings;
}): string[] {
  const { budgets, transactions, settings } = params;
  const currentMonth = getCurrentMonthKey();
  const alerts: string[] = [];

  for (const budget of budgets.filter((b) => b.month === currentMonth)) {
    const status = evaluateBudget(budget, transactions);
    const title = budget.category ? CATEGORIES[budget.category].label : 'Overall Monthly Budget';

    if (status.isExceeded) {
      const over = formatCurrency(Math.abs(status.remaining), settings.currency);
      const msg = `${title} exceeded by ${over}.`;
      alerts.push(msg);
      if (settings.notificationsEnabled && settings.budgetAlertsEnabled) {
        showAppNotification(`Budget Exceeded: ${title}`, msg);
      }
    } else if (status.isApproachingLimit) {
      const msg = `${Math.round(status.utilizationPercentage)}% of ${title} used.`;
      alerts.push(msg);
      if (settings.notificationsEnabled && settings.budgetAlertsEnabled) {
        showAppNotification('Approaching Budget Limit', msg);
      }
    }
  }
  return alerts;
}
