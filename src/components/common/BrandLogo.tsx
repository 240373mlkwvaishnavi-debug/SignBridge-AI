import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  to?: string;
  compact?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  to = '/',
  compact = false,
  className,
}) => {
  const content = (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#06B6D4] to-[#8B5CF6] text-white shadow-sm">
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 11V6a2 2 0 0 0-4 0v4" />
          <path d="M14 10V4a2 2 0 0 0-4 0v6" />
          <path d="M10 10.5V5a2 2 0 0 0-4 0v9" />
          <path d="M6 14v-1a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2a7 7 0 0 0 14 0v-4a2 2 0 0 0-4 0" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
            SignBridge <span className="text-[#2563EB]">AI</span>
          </span>
          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
            Two-Way Sign Translator
          </span>
        </div>
      )}
    </div>
  );

  return to ? <Link to={to}>{content}</Link> : content;
};
