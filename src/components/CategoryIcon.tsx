import React from 'react';
import {
  Banknote,
  Briefcase,
  Car,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Laptop,
  MoreHorizontal,
  Plane,
  PlusCircle,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react';
import { CATEGORIES, TransactionCategory } from '../types/finance';

const ICON_MAP: Record<TransactionCategory, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  foodAndDining: Utensils,
  transportation: Car,
  shopping: ShoppingBag,
  education: GraduationCap,
  entertainment: Film,
  healthcare: HeartPulse,
  billsAndUtilities: Zap,
  travel: Plane,
  personalCare: Sparkles,
  otherExpense: MoreHorizontal,
  salary: Banknote,
  freelancing: Laptop,
  business: Briefcase,
  investments: TrendingUp,
  gifts: Gift,
  otherIncome: PlusCircle,
};

interface CategoryIconProps {
  category: TransactionCategory;
  size?: 'sm' | 'md' | 'lg';
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ category, size = 'md' }) => {
  const meta = CATEGORIES[category] ?? CATEGORIES.otherExpense;
  const Icon = ICON_MAP[category] ?? MoreHorizontal;

  const boxClass =
    size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : size === 'lg'
        ? 'w-14 h-14 rounded-2xl'
        : 'w-11 h-11 rounded-xl';

  const iconClass =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';

  return (
    <div
      className={`${boxClass} shrink-0 flex items-center justify-center`}
      style={{ backgroundColor: `${meta.color}1F` }}
      aria-hidden="true"
    >
      <Icon className={iconClass} style={{ color: meta.color }} />
    </div>
  );
};
