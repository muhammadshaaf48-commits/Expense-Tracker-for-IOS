import React, { useState } from 'react';
import { CurrencyCode } from '../types/finance';
import { formatCurrency } from '../utils/currency';
import {
  CategorySpendingItem,
  DailySpendingPoint,
  MonthlyCashFlowPoint,
} from '../utils/financialCalculator';

export const DailySpendingChart: React.FC<{
  points: DailySpendingPoint[];
  currency: CurrencyCode;
}> = ({ points, currency }) => {
  const [activeDay, setActiveDay] = useState<number | null>(null);
  const maxVal = Math.max(1, ...points.map((p) => p.amount));
  const width = 560;
  const height = 160;
  const padBottom = 22;
  const chartHeight = height - padBottom;
  const count = Math.max(1, points.length);
  const slotW = width / count;
  const barW = Math.max(4, slotW * 0.62);

  const selectedPoint = activeDay !== null ? points.find((p) => p.day === activeDay) : null;

  return (
    <div className="space-y-2">
      <div className="h-5 flex items-center justify-end text-xs text-slate-500 dark:text-slate-400">
        {selectedPoint ? (
          <span className="font-num font-medium text-[#14213D] dark:text-[#F8FAFC]">
            Day {selectedPoint.day}: {formatCurrency(selectedPoint.amount, currency)}
          </span>
        ) : (
          <span>Tap a bar to inspect daily total</span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-40 overflow-visible select-none"
        role="img"
        aria-label="Daily spending chart"
      >
        <line
          x1={0}
          y1={chartHeight}
          x2={width}
          y2={chartHeight}
          className="stroke-slate-200 dark:stroke-white/10"
          strokeWidth={1}
        />
        <line
          x1={0}
          y1={chartHeight / 2}
          x2={width}
          y2={chartHeight / 2}
          className="stroke-slate-200/70 dark:stroke-white/10"
          strokeDasharray="4 4"
          strokeWidth={1}
        />

        {points.map((pt, idx) => {
          const ratio = pt.amount / maxVal;
          const barH = pt.amount > 0 ? Math.max(4, ratio * (chartHeight - 10)) : 0;
          const x = idx * slotW + (slotW - barW) / 2;
          const y = chartHeight - barH;
          const isSelected = activeDay === pt.day;

          return (
            <g
              key={pt.day}
              onClick={() => setActiveDay(isSelected ? null : pt.day)}
              className="cursor-pointer"
            >
              <rect
                x={idx * slotW}
                y={0}
                width={slotW}
                height={chartHeight}
                fill="transparent"
              />
              {barH > 0 && (
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx={3}
                  fill={isSelected ? '#14213D' : '#2563EB'}
                  className="transition-opacity duration-150 hover:opacity-85"
                />
              )}
              {(pt.day === 1 || pt.day === 8 || pt.day === 15 || pt.day === 22 || pt.day === points.length) && (
                <text
                  x={idx * slotW + slotW / 2}
                  y={height - 4}
                  textAnchor="middle"
                  className="fill-slate-400 dark:fill-slate-500 text-[11px] font-num"
                >
                  {pt.day}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const ExpenseDonutChart: React.FC<{
  breakdown: CategorySpendingItem[];
  totalFormatted: string;
}> = ({ breakdown, totalFormatted }) => {
  const size = 200;
  const strokeWidth = 28;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = breakdown.reduce((acc, item) => acc + item.amount, 0) || 1;

  let cumulativeOffset = 0;

  return (
    <div className="relative flex items-center justify-center py-2">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        role="img"
        aria-label="Expense breakdown donut chart"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-slate-100 dark:stroke-white/10"
          strokeWidth={strokeWidth}
        />
        {breakdown.map((item) => {
          const segmentLen = (item.amount / total) * circumference;
          const gap = breakdown.length > 1 ? 3 : 0;
          const visibleLen = Math.max(2, segmentLen - gap);
          const dashOffset = -cumulativeOffset;
          cumulativeOffset += segmentLen;

          return (
            <circle
              key={item.category.id}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={item.category.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${visibleLen} ${circumference - visibleLen}`}
              strokeDashoffset={dashOffset}
            />
          );
        })}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-[11px] text-slate-500 dark:text-slate-400">Total Spent</span>
        <span className="font-num text-base font-bold text-[#14213D] dark:text-[#F8FAFC]">
          {totalFormatted}
        </span>
      </div>
    </div>
  );
};

export const MonthlyTrendChart: React.FC<{
  trend: MonthlyCashFlowPoint[];
  currency: CurrencyCode;
}> = ({ trend, currency }) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const width = 560;
  const height = 180;
  const padX = 24;
  const padTop = 18;
  const padBottom = 26;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;
  const maxVal = Math.max(1, ...trend.map((t) => t.expense));

  const coords = trend.map((pt, idx) => {
    const x = trend.length > 1 ? padX + (idx / (trend.length - 1)) * chartW : width / 2;
    const y = padTop + chartH * (1 - pt.expense / maxVal);
    return { x, y, pt };
  });

  const lineD = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const areaD =
    coords.length >= 2
      ? `${lineD} L ${coords[coords.length - 1].x} ${padTop + chartH} L ${coords[0].x} ${padTop + chartH} Z`
      : '';

  const activePoint = activeIdx !== null ? trend[activeIdx] : null;

  return (
    <div className="space-y-2">
      <div className="h-5 flex items-center justify-end text-xs text-slate-500 dark:text-slate-400">
        {activePoint ? (
          <span className="font-num font-medium text-[#14213D] dark:text-[#F8FAFC]">
            {activePoint.label}: {formatCurrency(activePoint.expense, currency)}
          </span>
        ) : (
          <span>Tap a point to inspect monthly expenses</span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-44 overflow-visible select-none"
        role="img"
        aria-label="Monthly spending trend line chart"
      >
        <defs>
          <linearGradient id="spendwiseTrendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        <line
          x1={padX}
          y1={padTop + chartH}
          x2={width - padX}
          y2={padTop + chartH}
          className="stroke-slate-200 dark:stroke-white/10"
          strokeWidth={1}
        />
        <line
          x1={padX}
          y1={padTop + chartH / 2}
          x2={width - padX}
          y2={padTop + chartH / 2}
          className="stroke-slate-200/70 dark:stroke-white/10"
          strokeDasharray="4 4"
          strokeWidth={1}
        />

        {areaD && <path d={areaD} fill="url(#spendwiseTrendFill)" />}
        {lineD && (
          <path
            d={lineD}
            fill="none"
            stroke="#2563EB"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {coords.map(({ x, y, pt }, idx) => (
          <g
            key={pt.monthKey}
            onClick={() => setActiveIdx(activeIdx === idx ? null : idx)}
            className="cursor-pointer"
          >
            <circle cx={x} cy={y} r={14} fill="transparent" />
            <circle cx={x} cy={y} r={activeIdx === idx ? 6 : 4.5} fill="#2563EB" stroke="#FFFFFF" strokeWidth={2} />
            <text
              x={x}
              y={height - 6}
              textAnchor="middle"
              className="fill-slate-400 dark:fill-slate-500 text-[11px]"
            >
              {pt.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

export const IncomeVsExpenseChart: React.FC<{
  trend: MonthlyCashFlowPoint[];
  currency: CurrencyCode;
}> = ({ trend, currency }) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const width = 560;
  const height = 185;
  const padBottom = 26;
  const chartH = height - padBottom;
  const maxVal = Math.max(1, ...trend.flatMap((t) => [t.income, t.expense]));
  const groupW = width / Math.max(1, trend.length);
  const barW = Math.min(24, Math.max(10, groupW * 0.28));
  const gap = 4;

  const activePoint = activeIdx !== null ? trend[activeIdx] : null;

  return (
    <div className="space-y-2">
      <div className="h-5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" aria-hidden="true" />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" aria-hidden="true" />
            Expense
          </span>
        </div>
        {activePoint && (
          <span className="font-num font-medium text-[#14213D] dark:text-[#F8FAFC]">
            {activePoint.label}: +{formatCurrency(activePoint.income, currency, { compact: true })} / -{formatCurrency(activePoint.expense, currency, { compact: true })}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-44 overflow-visible select-none"
        role="img"
        aria-label="Income versus expense bar chart"
      >
        <line
          x1={0}
          y1={chartH}
          x2={width}
          y2={chartH}
          className="stroke-slate-200 dark:stroke-white/10"
          strokeWidth={1}
        />
        <line
          x1={0}
          y1={chartH / 2}
          x2={width}
          y2={chartH / 2}
          className="stroke-slate-200/70 dark:stroke-white/10"
          strokeDasharray="4 4"
          strokeWidth={1}
        />

        {trend.map((item, idx) => {
          const cx = idx * groupW + groupW / 2;
          const incH = item.income > 0 ? Math.max(4, (item.income / maxVal) * (chartH - 10)) : 0;
          const expH = item.expense > 0 ? Math.max(4, (item.expense / maxVal) * (chartH - 10)) : 0;

          return (
            <g
              key={item.monthKey}
              onClick={() => setActiveIdx(activeIdx === idx ? null : idx)}
              className="cursor-pointer"
            >
              <rect x={idx * groupW} y={0} width={groupW} height={chartH} fill="transparent" />
              {incH > 0 && (
                <rect
                  x={cx - barW - gap / 2}
                  y={chartH - incH}
                  width={barW}
                  height={incH}
                  rx={4}
                  fill="#16A34A"
                />
              )}
              {expH > 0 && (
                <rect
                  x={cx + gap / 2}
                  y={chartH - expH}
                  width={barW}
                  height={expH}
                  rx={4}
                  fill="#EF4444"
                />
              )}
              <text
                x={cx}
                y={height - 6}
                textAnchor="middle"
                className="fill-slate-400 dark:fill-slate-500 text-[11px]"
              >
                {item.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
