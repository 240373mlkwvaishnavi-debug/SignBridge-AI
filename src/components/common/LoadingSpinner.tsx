import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

interface LoadingSpinnerProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  label = 'Loading...',
  size = 'md',
  className,
}) => {
  const sizes = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-9 w-9',
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('inline-flex items-center gap-2.5 text-slate-600 dark:text-slate-300', className)}
    >
      <Loader2 className={cn('animate-spin text-[#2563EB]', sizes[size])} />
      {label && <span className="text-sm font-medium">{label}</span>}
    </div>
  );
};

export const SkeletonCard: React.FC<{ lines?: number; className?: string }> = ({
  lines = 3,
  className,
}) => (
  <div className={cn('sb-card p-5 animate-pulse space-y-3', className)}>
    <div className="h-4 w-1/3 rounded-md bg-slate-200 dark:bg-slate-800" />
    {Array.from({ length: lines }).map((_, idx) => (
      <div
        key={idx}
        className={cn(
          'h-3 rounded-md bg-slate-200/80 dark:bg-slate-800/80',
          idx === lines - 1 ? 'w-2/3' : 'w-full'
        )}
      />
    ))}
  </div>
);
