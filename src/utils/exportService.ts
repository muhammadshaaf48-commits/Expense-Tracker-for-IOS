import { jsPDF } from 'jspdf';
import {
  Budget,
  CATEGORIES,
  CURRENCIES,
  PAYMENT_METHODS,
  SavingsGoal,
  Transaction,
  UserSettings,
} from '../types/finance';
import { formatCurrency } from './currency';
import {
  formatFullDate,
  formatMonthTitle,
  formatReadableDateTime,
} from './date';
import {
  availableBalance,
  evaluateBudget,
  savingsProgress,
  totalExpenses,
  totalIncome,
  transactionsInMonth,
} from './financialCalculator';

export type ExportScope = 'selectedMonth' | 'allTime';
export type ExportFormat = 'csv' | 'pdf';

function csvEscape(field: string): string {
  const escaped = field.replace(/"/g, '""');
  return /[",\n]/.test(escaped) ? `"${escaped}"` : escaped;
}

function getPaymentLabel(id: Transaction['paymentMethod']): string {
  return PAYMENT_METHODS.find((m) => m.id === id)?.label ?? id;
}

async function deliverFile(blob: Blob, fileName: string, mimeType: string): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], fileName, { type: mimeType });
  if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: 'SpendWise Financial Report',
        files: [file],
      });
      return 'shared';
    } catch {
      // User dismissed share or share unavailable — fall back to direct browser download
    }
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}

export async function exportReport(params: {
  format: ExportFormat;
  scope: ExportScope;
  selectedMonth: string;
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingsGoal[];
  settings: UserSettings;
}): Promise<'shared' | 'downloaded'> {
  const { format, scope, selectedMonth, transactions, budgets, goals, settings } = params;
  const scoped = (
    scope === 'selectedMonth'
      ? transactionsInMonth(selectedMonth, transactions)
      : [...transactions]
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const income = totalIncome(scoped);
  const expense = totalExpenses(scoped);
  const balance = availableBalance(settings.startingBalance, transactions);
  const scopeLabel = scope === 'selectedMonth' ? formatMonthTitle(selectedMonth) : 'All Time';

  if (format === 'csv') {
    const lines: string[] = [
      'SpendWise Financial Report',
      `Scope,${csvEscape(scopeLabel)}`,
      `Currency,${csvEscape(CURRENCIES[settings.currency].label)}`,
      `Generated,${csvEscape(formatReadableDateTime(new Date().toISOString()))}`,
      '',
      'Summary Metric,Value',
      `Available Balance,${csvEscape(formatCurrency(balance, settings.currency))}`,
      `Income (${scopeLabel}),${csvEscape(formatCurrency(income, settings.currency))}`,
      `Expenses (${scopeLabel}),${csvEscape(formatCurrency(expense, settings.currency))}`,
      `Net Cash Flow,${csvEscape(formatCurrency(income - expense, settings.currency))}`,
      '',
      'Date,Title,Type,Category,Payment Method,Amount,Notes',
    ];

    for (const tx of scoped) {
      lines.push(
        [
          csvEscape(formatFullDate(tx.date)),
          csvEscape(tx.title),
          csvEscape(tx.type === 'income' ? 'Income' : 'Expense'),
          csvEscape(CATEGORIES[tx.category]?.label ?? tx.category),
          csvEscape(getPaymentLabel(tx.paymentMethod)),
          csvEscape(formatCurrency(tx.amount, settings.currency, { explicitType: tx.type })),
          csvEscape(tx.note),
        ].join(','),
      );
    }

    if (budgets.length > 0) {
      lines.push('');
      lines.push('Budgets (Month),Category,Budget Limit,Spent,Remaining,Utilization %');
      for (const b of budgets) {
        const st = evaluateBudget(b, transactions);
        const catTitle = b.category ? CATEGORIES[b.category].label : 'Overall Monthly Budget';
        lines.push(
          [
            csvEscape(b.month),
            csvEscape(catTitle),
            csvEscape(formatCurrency(b.budgetAmount, settings.currency)),
            csvEscape(formatCurrency(st.spent, settings.currency)),
            csvEscape(formatCurrency(st.remaining, settings.currency)),
            `${st.utilizationPercentage.toFixed(1)}%`,
          ].join(','),
        );
      }
    }

    if (goals.length > 0) {
      lines.push('');
      lines.push('Savings Goal,Current Saved,Target Amount,Target Date,Progress %');
      for (const g of goals) {
        const pct = savingsProgress(g.currentAmount, g.targetAmount);
        lines.push(
          [
            csvEscape(g.goalTitle),
            csvEscape(formatCurrency(g.currentAmount, settings.currency)),
            csvEscape(formatCurrency(g.targetAmount, settings.currency)),
            csvEscape(g.targetDate),
            `${pct.toFixed(1)}%`,
          ].join(','),
        );
      }
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    return deliverFile(blob, `SpendWise_Report_${selectedMonth}.csv`, 'text/csv');
  }

  // PDF generation via jsPDF
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  // Navy Header Banner
  doc.setFillColor(20, 33, 61);
  doc.roundedRect(margin, y, contentWidth, 72, 10, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('SpendWise Financial Report', margin + 16, y + 28);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const owner = settings.name.trim() || 'SpendWise User';
  doc.text(`Prepared for ${owner}  |  ${scopeLabel}  |  ${formatFullDate(new Date().toISOString())}`, margin + 16, y + 50);
  y += 90;

  // KPI Boxes
  const boxW = (contentWidth - 20) / 3;
  const kpis: Array<{ label: string; value: string; color: [number, number, number] }> = [
    { label: 'Available Balance', value: formatCurrency(balance, settings.currency), color: [37, 99, 235] },
    { label: 'Total Income', value: formatCurrency(income, settings.currency), color: [22, 163, 74] },
    { label: 'Total Expenses', value: formatCurrency(expense, settings.currency), color: [239, 68, 68] },
  ];
  kpis.forEach((kpi, idx) => {
    const bx = margin + idx * (boxW + 10);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(bx, y, boxW, 54, 8, 8, 'FD');
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(kpi.label, bx + 10, y + 18);
    doc.setTextColor(...kpi.color);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(kpi.value, bx + 10, y + 38);
  });
  y += 74;

  // Transactions Table
  doc.setTextColor(20, 33, 61);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(`Transactions (${scoped.length})`, margin, y);
  y += 18;

  if (scoped.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('No transactions recorded for this period.', margin, y);
    y += 20;
  } else {
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('DATE', margin, y);
    doc.text('TITLE', margin + 82, y);
    doc.text('CATEGORY', margin + 240, y);
    doc.text('METHOD', margin + 350, y);
    doc.text('AMOUNT', margin + 455, y);
    y += 6;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, margin + contentWidth, y);
    y += 14;

    for (const tx of scoped) {
      ensureSpace(18);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(20, 33, 61);
      doc.text(formatFullDate(tx.date), margin, y);
      doc.text(tx.title.slice(0, 26), margin + 82, y);
      doc.text((CATEGORIES[tx.category]?.label ?? tx.category).slice(0, 18), margin + 240, y);
      doc.text(getPaymentLabel(tx.paymentMethod).slice(0, 16), margin + 350, y);
      if (tx.type === 'income') doc.setTextColor(22, 163, 74);
      else doc.setTextColor(239, 68, 68);
      doc.setFont('helvetica', 'bold');
      doc.text(formatCurrency(tx.amount, settings.currency, { explicitType: tx.type }), margin + 455, y);
      y += 17;
    }
  }

  const relevantBudgets =
    scope === 'selectedMonth' ? budgets.filter((b) => b.month === selectedMonth) : budgets;

  if (relevantBudgets.length > 0) {
    ensureSpace(46);
    y += 12;
    doc.setTextColor(20, 33, 61);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('Budgets', margin, y);
    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    for (const b of relevantBudgets) {
      ensureSpace(16);
      const st = evaluateBudget(b, transactions);
      const label = b.category ? CATEGORIES[b.category].label : 'Overall Monthly Budget';
      doc.text(
        `${label} (${b.month}) — Spent ${formatCurrency(st.spent, settings.currency)} of ${formatCurrency(b.budgetAmount, settings.currency)} (${st.utilizationPercentage.toFixed(1)}%)`,
        margin,
        y,
      );
      y += 15;
    }
  }

  if (goals.length > 0) {
    ensureSpace(46);
    y += 12;
    doc.setTextColor(20, 33, 61);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('Savings Goals', margin, y);
    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    for (const g of goals) {
      ensureSpace(16);
      const pct = savingsProgress(g.currentAmount, g.targetAmount);
      doc.text(
        `${g.goalTitle} — ${formatCurrency(g.currentAmount, settings.currency)} / ${formatCurrency(g.targetAmount, settings.currency)} (${pct.toFixed(1)}%)`,
        margin,
        y,
      );
      y += 15;
    }
  }

  const pdfBlob = doc.output('blob');
  return deliverFile(pdfBlob, `SpendWise_Report_${selectedMonth}.pdf`, 'application/pdf');
}
