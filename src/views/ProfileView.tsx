import React, { useMemo, useState } from 'react';
import {
  Bell,
  Database,
  FileSpreadsheet,
  FileText,
  Info,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  AppTheme,
  Budget,
  CURRENCIES,
  CurrencyCode,
  SavingsGoal,
  Transaction,
  UserSettings,
} from '../types/finance';
import { editableAmountString, parseDecimalInput } from '../utils/currency';
import { formatMonthTitle } from '../utils/date';
import { ExportFormat, ExportScope, exportReport } from '../utils/exportService';
import {
  isBrowserNotificationSupported,
  requestBrowserNotificationPermission,
  showAppNotification,
} from '../utils/notifications';
import { ConfirmModal } from '../components/ConfirmModal';
import { PWAInstallButton } from '../components/PWAControls';

interface ProfileViewProps {
  settings: UserSettings;
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  selectedMonth: string;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onLoadDemoData: () => void;
  onClearAllData: () => void;
  onNotifyToast: (msg: string) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  settings,
  transactions,
  budgets,
  goals,
  selectedMonth,
  onUpdateSettings,
  onLoadDemoData,
  onClearAllData,
  onNotifyToast,
}) => {
  const [startingBalanceText, setStartingBalanceText] = useState(
    editableAmountString(settings.startingBalance) || '0',
  );
  const [exportScope, setExportScope] = useState<ExportScope>('selectedMonth');
  const [isExporting, setIsExporting] = useState(false);
  const [confirmLoadDemo, setConfirmLoadDemo] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [showAbout, setShowAbout] = useState(false);

  const initials = useMemo(() => {
    const parts = settings.name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'SW';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }, [settings.name]);

  const handleStartingBalanceBlur = () => {
    const parsed = parseDecimalInput(startingBalanceText || '0');
    if (parsed !== null && parsed >= 0) {
      onUpdateSettings({ startingBalance: parsed });
    } else {
      setStartingBalanceText(editableAmountString(settings.startingBalance) || '0');
    }
  };

  const handleNotificationToggle = async (checked: boolean) => {
    if (!checked) {
      onUpdateSettings({ notificationsEnabled: false });
      return;
    }
    const granted = await requestBrowserNotificationPermission();
    if (granted) {
      onUpdateSettings({ notificationsEnabled: true });
      showAppNotification('SpendWise Notifications Active', 'Budget alerts and reminders are enabled.');
      onNotifyToast('Browser notifications enabled.');
    } else {
      onUpdateSettings({ notificationsEnabled: false });
      onNotifyToast('Notification permission was not granted by your browser.');
    }
  };

  const handleExport = async (format: ExportFormat) => {
    setIsExporting(true);
    try {
      const delivery = await exportReport({
        format,
        scope: exportScope,
        selectedMonth,
        transactions,
        budgets,
        goals,
        settings,
      });
      onNotifyToast(
        delivery === 'shared'
          ? `${format.toUpperCase()} report ready to share.`
          : `${format.toUpperCase()} report downloaded.`,
      );
    } catch {
      onNotifyToast('Unable to export report. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const notifSupported = isBrowserNotificationSupported();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#14213D] dark:text-[#F8FAFC]">
          Profile &amp; Settings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Preferences, notifications, exports, and local device storage
        </p>
      </div>

      {/* User Identity Card */}
      <section className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#14213D] dark:bg-[#2563EB] text-white font-display text-lg font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-base font-bold text-[#14213D] dark:text-[#F8FAFC] truncate">
              {settings.name.trim() || 'SpendWise Ledger'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-num">
              {transactions.length} transactions · {budgets.length} budgets · {goals.length} goals
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              value={settings.name}
              onChange={(e) => onUpdateSettings({ name: e.target.value })}
              placeholder="Your name"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Preferred Currency
            </label>
            <select
              value={settings.currency}
              onChange={(e) => onUpdateSettings({ currency: e.target.value as CurrencyCode })}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
            >
              {Object.values(CURRENCIES).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label} — {c.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Starting Balance
            </label>
            <div className="flex items-center min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 focus-within:border-[#2563EB]">
              <span className="text-sm font-semibold text-slate-500 mr-2">
                {CURRENCIES[settings.currency].symbol}
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={startingBalanceText}
                onChange={(e) => setStartingBalanceText(e.target.value)}
                onBlur={handleStartingBalanceBlur}
                className="w-full bg-transparent text-sm font-num font-semibold outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Appearance & Notifications */}
        <section className="lg:col-span-6 bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 space-y-5">
          <div>
            <h2 className="font-display text-base font-bold text-[#14213D] dark:text-[#F8FAFC]">
              Appearance
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
              Choose how SpendWise looks in your browser
            </p>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-[#101827] rounded-xl">
              {(['system', 'light', 'dark'] as AppTheme[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: mode })}
                  className={`min-h-[42px] rounded-lg text-xs font-semibold capitalize transition-colors ${
                    settings.theme === mode
                      ? 'bg-white dark:bg-[#192234] text-[#14213D] dark:text-[#F8FAFC] shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-white/10 space-y-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#2563EB]" />
              <h2 className="font-display text-base font-bold text-[#14213D] dark:text-[#F8FAFC]">
                Notifications
              </h2>
            </div>

            {!notifSupported ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Browser notifications are not supported in this browser environment.
              </p>
            ) : (
              <div className="space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold">Enable Browser Notifications</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Request permission for budget threshold alerts
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.notificationsEnabled}
                    onChange={(e) => handleNotificationToggle(e.target.checked)}
                    className="w-5 h-5 accent-[#2563EB] shrink-0"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold">Budget Limit Alerts</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Alert when spending reaches 80% or exceeds a budget
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.budgetAlertsEnabled}
                    onChange={(e) => onUpdateSettings({ budgetAlertsEnabled: e.target.checked })}
                    className="w-5 h-5 accent-[#2563EB] shrink-0"
                  />
                </label>

                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.dailyReminderEnabled}
                      onChange={(e) => onUpdateSettings({ dailyReminderEnabled: e.target.checked })}
                      className="w-5 h-5 accent-[#2563EB] shrink-0"
                    />
                    <div>
                      <div className="text-sm font-semibold">Daily Logging Reminder</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Preferred reminder time
                      </div>
                    </div>
                  </label>
                  <input
                    type="time"
                    value={settings.dailyReminderTime}
                    onChange={(e) => onUpdateSettings({ dailyReminderTime: e.target.value })}
                    aria-label="Daily reminder time"
                    className="min-h-[40px] px-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-xs font-num outline-none"
                  />
                </div>

                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="text-sm font-semibold">Savings Goal Reminders</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Highlight upcoming savings goal dates
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.goalRemindersEnabled}
                    onChange={(e) => onUpdateSettings({ goalRemindersEnabled: e.target.checked })}
                    className="w-5 h-5 accent-[#2563EB] shrink-0"
                  />
                </label>
              </div>
            )}
          </div>
        </section>

        {/* Reports Export & Data Controls */}
        <section className="lg:col-span-6 space-y-4">
          <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#14213D] dark:text-[#F8FAFC]">
                Export Financial Reports
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Download or share transactions, budgets, and goals
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-[#101827] rounded-xl">
              <button
                type="button"
                onClick={() => setExportScope('selectedMonth')}
                className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold truncate transition-colors ${
                  exportScope === 'selectedMonth'
                    ? 'bg-white dark:bg-[#192234] text-[#14213D] dark:text-[#F8FAFC] shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {formatMonthTitle(selectedMonth)}
              </button>
              <button
                type="button"
                onClick={() => setExportScope('allTime')}
                className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold transition-colors ${
                  exportScope === 'allTime'
                    ? 'bg-white dark:bg-[#192234] text-[#14213D] dark:text-[#F8FAFC] shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                All Time
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => handleExport('csv')}
                className="min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-white/15 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#16A34A]" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                disabled={isExporting}
                onClick={() => handleExport('pdf')}
                className="min-h-[46px] px-4 rounded-xl bg-[#2563EB] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50"
              >
                <FileText className="w-4 h-4" />
                <span>Export PDF</span>
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-[#14213D] dark:text-[#F8FAFC]">
              App &amp; Data Management
            </h2>

            <PWAInstallButton variant="full" />

            <button
              type="button"
              onClick={() => setConfirmLoadDemo(true)}
              className="w-full min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-white/15 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-white/10"
            >
              <Database className="w-4 h-4 text-[#2563EB]" />
              <span>Load Demo Data</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="w-full min-h-[44px] px-4 rounded-xl border border-red-200 dark:border-red-500/30 text-sm font-semibold text-[#EF4444] flex items-center justify-center gap-2 hover:bg-red-50 dark:hover:bg-red-500/10"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear All Data</span>
            </button>

            <div className="pt-2 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
                <span>SpendWise v1.0.0 · Local Browser Storage</span>
              </span>
              <button
                type="button"
                onClick={() => setShowAbout(true)}
                className="font-semibold text-[#2563EB] inline-flex items-center gap-1 hover:opacity-80"
              >
                <Info className="w-3.5 h-3.5" />
                <span>About</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      <ConfirmModal
        open={confirmLoadDemo}
        title="Load demo financial data?"
        description="This replaces your current transactions, budgets, and savings goals with sample records across recent months."
        confirmLabel="Load Demo Data"
        destructive={false}
        onConfirm={() => {
          setConfirmLoadDemo(false);
          onLoadDemoData();
        }}
        onCancel={() => setConfirmLoadDemo(false)}
      />

      <ConfirmModal
        open={confirmClearAll}
        title="Clear all financial data?"
        description="This permanently removes all transactions, budgets, savings goals, and resets your starting balance to zero."
        confirmLabel="Clear Everything"
        destructive={true}
        onConfirm={() => {
          setConfirmClearAll(false);
          onClearAllData();
        }}
        onCancel={() => setConfirmClearAll(false)}
      />

      {showAbout && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="About SpendWise"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#192234] border border-slate-200 dark:border-white/10 p-6 space-y-3 shadow-xl">
            <h3 className="font-display text-lg font-bold text-[#14213D] dark:text-[#F8FAFC]">
              About SpendWise
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              SpendWise is an offline-capable personal finance web app designed for Android mobile browsers and desktop. All transactions, budgets, and savings goals are stored privately on your device in local browser storage.
            </p>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Version 1.0.0 · Progressive Web App
            </div>
            <button
              type="button"
              onClick={() => setShowAbout(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#2563EB] text-white text-sm font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
