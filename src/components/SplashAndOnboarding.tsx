import React, { useState } from 'react';
import { PieChart, Target, Wallet } from 'lucide-react';
import { CURRENCIES, CurrencyCode } from '../types/finance';
import { parseDecimalInput } from '../utils/currency';

export const SplashScreen: React.FC = () => {
  return (
    <div className="fixed inset-0 z-50 bg-[#14213D] flex flex-col items-center justify-center p-6 text-white">
      <div className="w-20 h-20 rounded-2xl bg-[#2563EB] flex items-center justify-center shadow-lg">
        <Wallet className="w-9 h-9 text-white" />
      </div>
      <h1 className="mt-5 font-display text-3xl font-bold tracking-tight">SpendWise</h1>
      <p className="mt-1.5 text-sm text-white/75">Smart Personal Finance</p>
    </div>
  );
};

interface OnboardingFlowProps {
  initialCurrency: CurrencyCode;
  onComplete: (params: {
    name: string;
    currency: CurrencyCode;
    startingBalance: number;
    loadDemoData: boolean;
  }) => void;
}

const SLIDES = [
  {
    icon: Wallet,
    color: '#2563EB',
    title: 'Track Every Dollar Clearly',
    subtitle:
      'Record daily income and expenses in seconds with clear categories and automatic balance updates.',
  },
  {
    icon: PieChart,
    color: '#16A34A',
    title: 'Real Insights & Budgets',
    subtitle:
      'Monitor monthly budgets, inspect category breakdowns, and catch spending limits early.',
  },
  {
    icon: Target,
    color: '#14213D',
    title: 'Reach Your Savings Goals',
    subtitle:
      'Set targets with timelines, export CSV or PDF reports, and keep your data privately on your device.',
  },
];

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialCurrency,
  onComplete,
}) => {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(initialCurrency);
  const [startingBalanceText, setStartingBalanceText] = useState('');
  const [loadDemo, setLoadDemo] = useState(false);

  const finish = () => {
    const parsed = parseDecimalInput(startingBalanceText);
    onComplete({
      name: name.trim(),
      currency,
      startingBalance: parsed !== null && parsed >= 0 ? parsed : 0,
      loadDemoData: loadDemo,
    });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#101827] text-[#14213D] dark:text-[#F8FAFC] flex flex-col">
      <header className="max-w-2xl w-full mx-auto px-5 pt-5 flex items-center justify-between">
        <span className="font-display text-lg font-bold whitespace-nowrap">SpendWise</span>
        {step < 3 && (
          <button
            type="button"
            onClick={finish}
            className="min-h-[44px] px-3 text-sm font-semibold text-[#2563EB] hover:opacity-80"
          >
            Skip
          </button>
        )}
      </header>

      <div className="flex-1 max-w-2xl w-full mx-auto px-5 py-6 flex flex-col justify-between">
        {step < 3 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center max-w-md mx-auto py-8">
            {(() => {
              const SlideIcon = SLIDES[step].icon;
              return (
                <div
                  className="w-24 h-24 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: `${SLIDES[step].color}1F` }}
                >
                  <SlideIcon className="w-11 h-11" style={{ color: SLIDES[step].color }} />
                </div>
              );
            })()}

            <h2 className="mt-7 font-display text-2xl font-bold text-balance">
              {SLIDES[step].title}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {SLIDES[step].subtitle}
            </p>
          </div>
        ) : (
          <div className="flex-1 max-w-md w-full mx-auto py-2 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-bold">Personalize Your Ledger</h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                Optional setup — all records stay locally in your browser with no account required.
              </p>
            </div>

            <div className="bg-white dark:bg-[#192234] border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Your Name (Optional)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Alex Morgan"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 text-sm outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Preferred Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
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
                  Starting Balance (Optional)
                </label>
                <div className="flex items-center min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#101827] border border-slate-200 dark:border-white/15 focus-within:border-[#2563EB]">
                  <span className="text-sm font-semibold text-slate-500 mr-2">
                    {CURRENCIES[currency].symbol}
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    value={startingBalanceText}
                    onChange={(e) => setStartingBalanceText(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-transparent text-sm font-num outline-none"
                  />
                </div>
              </div>

              <label className="flex items-start justify-between gap-4 pt-2 cursor-pointer">
                <div>
                  <div className="text-sm font-semibold">Load Demo Data</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Populate sample transactions, budgets, and goals for previewing.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={loadDemo}
                  onChange={(e) => setLoadDemo(e.target.checked)}
                  className="mt-1 w-5 h-5 accent-[#2563EB] shrink-0"
                />
              </label>
            </div>
          </div>
        )}

        <div className="max-w-md w-full mx-auto space-y-4 pt-4">
          <div className="flex items-center justify-center gap-2" aria-hidden="true">
            {[0, 1, 2, 3].map((dot) => (
              <span
                key={dot}
                className={`rounded-full transition-all ${
                  dot === step
                    ? 'w-6 h-2 bg-[#2563EB]'
                    : 'w-2 h-2 bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => (step < 3 ? setStep(step + 1) : finish())}
            className="w-full min-h-[48px] rounded-xl bg-[#2563EB] text-white font-semibold text-sm hover:opacity-95 active:scale-[0.99] transition-all"
          >
            {step < 3 ? 'Continue' : 'Get Started'}
          </button>
        </div>
      </div>
    </div>
  );
};
