import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Camera,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  HelpCircle,
  History,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageSquareText,
  Mic,
  Radio,
  Settings,
  Shield,
  Volume2,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/utils/cn';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/text-to-sign', label: 'Text to Sign', icon: MessageSquareText },
  { to: '/voice-to-sign', label: 'Voice to Sign', icon: Mic },
  { to: '/sign-to-text', label: 'Sign to Text', icon: Camera },
  { to: '/sign-to-voice', label: 'Sign to Voice', icon: Volume2 },
  { to: '/live-translator', label: 'Live Translator', icon: Radio },
  { to: '/history', label: 'Translation History', icon: History },
  { to: '/learning', label: 'Sign Learning', icon: GraduationCap },
  { to: '/saved', label: 'Saved Translations', icon: Bookmark },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/help', label: 'Help & Support', icon: HelpCircle },
];

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { addToast } = useAppStore();
  const { profile, authUser, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const displayName =
    profile?.full_name || authUser?.name || authUser?.email?.split('@')[0] || 'Guest User';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('');

  const handleAuthAction = async () => {
    onCloseMobile();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      await logout();
      addToast({
        title: 'Signed out',
        description: 'You have been logged out safely.',
        variant: 'info',
      });
      navigate('/login');
    } catch (err) {
      addToast({
        title: 'Logout failed',
        description: err instanceof Error ? err.message : 'Unable to sign out.',
        variant: 'error',
      });
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-[#111827] border-r border-slate-200/80 dark:border-slate-800">
      <div className="flex flex-col overflow-y-auto">
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-100 dark:border-slate-800">
          <BrandLogo to={isAuthenticated ? '/dashboard' : '/'} compact={collapsed} />
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#2563EB]"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="p-3 space-y-1" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                    isActive
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white',
                    collapsed && 'justify-center px-2'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}

          {profile?.role === 'admin' && (
            <NavLink
              to="/admin"
              onClick={onCloseMobile}
              title={collapsed ? 'Admin Dashboard' : undefined}
              className={({ isActive }) =>
                cn(
                  'mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all border border-purple-200 dark:border-purple-900/50',
                  isActive
                    ? 'bg-[#8B5CF6] text-white'
                    : 'bg-purple-50/70 dark:bg-purple-950/30 text-[#8B5CF6]',
                  collapsed && 'justify-center px-2'
                )
              }
            >
              <Shield className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">Admin Console</span>}
            </NavLink>
          )}
        </nav>
      </div>

      <div className="border-t border-slate-100 dark:border-slate-800 p-3 space-y-2">
        {!collapsed && isAuthenticated && (
          <NavLink
            to="/profile"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={displayName}
                className="h-8 w-8 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#06B6D4] text-xs font-bold text-white">
                {initials || 'SB'}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                {displayName}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {profile?.user_type || 'Hearing'} · {profile?.preferred_sign_language || 'ISL'}
              </p>
            </div>
          </NavLink>
        )}

        <button
          type="button"
          onClick={handleAuthAction}
          className={cn(
            'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-[#DC2626] transition-colors',
            collapsed && 'justify-center px-2'
          )}
        >
          {isAuthenticated ? (
            <LogOut className="h-4 w-4 shrink-0" />
          ) : (
            <LogIn className="h-4 w-4 shrink-0" />
          )}
          {!collapsed && <span>{isAuthenticated ? 'Logout' : 'Sign In'}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          'hidden lg:block fixed inset-y-0 left-0 z-30 transition-all duration-200',
          collapsed ? 'w-[76px]' : 'w-64'
        )}
      >
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
};
