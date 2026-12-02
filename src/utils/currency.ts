import { CURRENCIES, CurrencyCode, TransactionType } from '../types/finance';

export function formatCurrency(
  amount: number,
  currencyCode: CurrencyCode,
  options?: {
    showSign?: boolean;
    explicitType?: TransactionType;
    compact?: boolean;
  },
): string {
  const meta = CURRENCIES[currencyCode] ?? CURRENCIES.USD;
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);

  let sign = '';
  if (options?.explicitType) {
    sign = options.explicitType === 'income' ? '+' : '-';
  } else if (options?.showSign) {
    if (safe > 0.0001) sign = '+';
    else if (safe < -0.0001) sign = '-';
  } else if (safe < -0.0001) {
    sign = '-';
  }

  let formattedNum: string;
  if (options?.compact && abs >= 1_000_000) {
    formattedNum = `${(abs / 1_000_000).toFixed(1)}M`;
  } else if (options?.compact && abs >= 1_000) {
    formattedNum = `${(abs / 1_000).toFixed(1)}K`;
  } else {
    formattedNum = abs.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  const spacer = meta.spaceAfterSymbol ? ' ' : '';
  return `${sign}${meta.symbol}${spacer}${formattedNum}`;
}

export function parseDecimalInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) return null;
  if (!/^-?\d+(\.\d{0,4})?$/.test(cleaned)) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : null;
}

export function editableAmountString(amount: number): string {
  if (!Number.isFinite(amount) || amount === 0) return '';
  const rounded = Math.round(amount * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}
