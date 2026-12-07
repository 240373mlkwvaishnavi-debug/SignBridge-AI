import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

interface DashboardCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: 'blue' | 'cyan' | 'purple' | 'green';
  className?: string;
}

export const DashboardCard: React.FC<DashboardCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'blue',
  className,
}) => {
  const accentStyles = {
    blue: 'bg-[#2563EB]/10 text-[#2563EB]',
    cyan: 'bg-[#06B6D4]/10 text-[#06B6D4]',
    purple: 'bg-[#8B5CF6]/10 text-[#8B5CF6]',
    green: 'bg-[#16A34A]/10 text-[#16A34A]',
  };

  return (
    <div className={cn('sb-card p-5 hover:-translate-y-0.5 hover:shadow-soft-lg', className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl',
            accentStyles[accent]
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
};
