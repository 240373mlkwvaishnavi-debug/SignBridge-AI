import React from 'react';
import { HelpCircle, Siren } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';

export const FloatingHelpButton: React.FC = () => {
  const { setEmergencyOpen } = useAppStore();
  const { isAuthenticated } = useAuth();

  return (
    <div className="fixed bottom-4 left-4 z-40 flex items-center gap-2">
      <button
        type="button"
        onClick={() => setEmergencyOpen(true)}
        aria-label="Open Emergency Communication Mode"
        className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-3.5 py-2 text-xs font-semibold text-white shadow-lg hover:bg-red-700 transition-colors"
      >
        <Siren className="h-4 w-4" />
        <span className="hidden sm:inline">Emergency Mode</span>
      </button>
      <Link
        to={isAuthenticated ? '/help' : '/#faq'}
        aria-label="Help and Support"
        title="Help & Support"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 shadow-md hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
      >
        <HelpCircle className="h-4 w-4" />
      </Link>
    </div>
  );
};
