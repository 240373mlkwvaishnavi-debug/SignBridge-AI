import React from 'react';
import { Link } from 'react-router-dom';
import { Github, Globe, Mail, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <BrandLogo />
            <p className="max-w-md text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Accessible two-way sign language communication platform connecting Deaf, hard-of-hearing, and hearing individuals across ISL, ASL, and BSL.
            </p>
            <div className="inline-flex items-center gap-2 rounded-xl bg-slate-100 dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
              WCAG-minded accessible interface · Demo-ready frontend architecture
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
              Platform
            </h3>
            <ul className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
              <li>
                <a href="/#features" className="hover:text-[#2563EB]">Features</a>
              </li>
              <li>
                <a href="/#how-it-works" className="hover:text-[#2563EB]">How It Works</a>
              </li>
              <li>
                <Link to="/text-to-sign" className="hover:text-[#2563EB]">Text to Sign</Link>
              </li>
              <li>
                <Link to="/live-translator" className="hover:text-[#2563EB]">Live Translator</Link>
              </li>
              <li>
                <Link to="/learning" className="hover:text-[#2563EB]">Learning Center</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
              Support & Legal
            </h3>
            <ul className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
              <li>
                <Link to="/help" className="hover:text-[#2563EB]">Help & FAQ</Link>
              </li>
              <li>
                <Link to="/help?tab=about" className="hover:text-[#2563EB]">About Project</Link>
              </li>
              <li>
                <Link to="/help?tab=privacy" className="hover:text-[#2563EB]">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/help?tab=terms" className="hover:text-[#2563EB]">Terms & Conditions</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-6 text-xs text-slate-500 dark:text-slate-400">
          <p>© 2026 SignBridge AI. Built for inclusive, barrier-free communication.</p>
          <div className="flex items-center gap-3">
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#2563EB]"
            >
              <Github className="h-4 w-4" />
            </a>
            <a
              href="mailto:support@signbridge.demo"
              aria-label="Email Support"
              className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#2563EB]"
            >
              <Mail className="h-4 w-4" />
            </a>
            <a
              href="/#languages"
              aria-label="Supported Languages"
              className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-[#2563EB]"
            >
              <Globe className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
