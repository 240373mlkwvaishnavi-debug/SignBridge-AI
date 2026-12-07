import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Bell,
  Camera,
  Check,
  CheckCheck,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Mic,
  Radio,
  Siren,
  Trash2,
} from 'lucide-react';
import { Sidebar } from './Sidebar';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { LanguageSelector } from '@/components/common/LanguageSelector';
import { useAppStore } from '@/context/useAppStore';
import { useAuth } from '@/context/AuthContext';
import { notificationsService } from '@/services/notificationsService';
import { cn, formatDateTime } from '@/utils/cn';

interface AppLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children, title }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const { signLanguage, setSignLanguage, setEmergencyOpen, addToast } = useAppStore();
  const {
    authUser,
    profile,
    isAuthenticated,
    notificationsList,
    unreadCount,
    refreshNotifications,
  } = useAuth();

  const displayName =
    profile?.full_name || authUser?.name || authUser?.email?.split('@')[0] || 'Guest';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('');

  const handleMarkRead = async (id: string) => {
    try {
      await notificationsService.markAsRead(id);
      await refreshNotifications();
    } catch (err) {
      addToast({
        title: 'Notification update failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleMarkAllRead = async () => {
    if (!authUser) return;
    try {
      await notificationsService.markAllAsRead(authUser.id);
      await refreshNotifications();
    } catch (err) {
      addToast({
        title: 'Failed to mark all as read',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  const handleDeleteNotif = async (id: string) => {
    try {
      await notificationsService.deleteNotification(id);
      await refreshNotifications();
    } catch (err) {
      addToast({
        title: 'Failed to delete notification',
        description: err instanceof Error ? err.message : undefined,
        variant: 'error',
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-100">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div
        className={cn(
          'flex min-h-screen flex-col transition-all duration-200 pb-16 lg:pb-0',
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'
        )}
      >
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-[#0B1120]/85 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open sidebar menu"
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              <Menu className="h-5 w-5" />
            </button>
            {title && (
              <h1 className="truncate text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {title}
              </h1>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:block">
              <LanguageSelector
                signLanguage={signLanguage}
                onSignLanguageChange={setSignLanguage}
                compact
              />
            </div>

            {isAuthenticated && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Notifications"
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-[#2563EB]"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#2563EB] px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] shadow-soft-lg z-50 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-4 py-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                        Notifications ({unreadCount} unread)
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {notificationsList.length === 0 ? (
                        <p className="p-5 text-center text-xs text-slate-400">
                          No notifications yet.
                        </p>
                      ) : (
                        notificationsList.map((n) => (
                          <div
                            key={n.id}
                            className={`p-3.5 text-xs space-y-1 ${
                              n.is_read
                                ? 'opacity-70'
                                : 'bg-blue-50/40 dark:bg-blue-950/20'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-bold text-slate-900 dark:text-white">
                                {n.title}
                              </p>
                              <div className="flex items-center gap-1 shrink-0">
                                {!n.is_read && (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkRead(n.id)}
                                    aria-label="Mark notification as read"
                                    className="rounded p-1 text-[#2563EB] hover:bg-blue-100 dark:hover:bg-blue-900/40"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDeleteNotif(n.id)}
                                  aria-label="Delete notification"
                                  className="rounded p-1 text-slate-400 hover:text-[#DC2626]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                            <p className="text-slate-600 dark:text-slate-300">{n.message}</p>
                            <p className="text-[10px] text-slate-400">
                              {formatDateTime(n.created_at)}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setEmergencyOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 transition-colors"
            >
              <Siren className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Emergency</span>
            </button>

            <ThemeToggle />

            {isAuthenticated ? (
              <NavLink
                to="/profile"
                className="flex h-9 w-9 items-center justify-center rounded-xl overflow-hidden bg-gradient-to-br from-[#2563EB] to-[#06B6D4] text-xs font-bold text-white shadow-sm"
                title={displayName}
              >
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials || 'SB'
                )}
              </NavLink>
            ) : (
              <NavLink to="/login" className="sb-btn-primary text-xs py-2 px-3">
                Sign In
              </NavLink>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 inset-x-0 z-30 flex lg:hidden items-center justify-around border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-md py-1.5 px-2"
      >
        {[
          { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
          { to: '/text-to-sign', label: 'Text', icon: MessageSquareText },
          { to: '/voice-to-sign', label: 'Voice', icon: Mic },
          { to: '/sign-to-text', label: 'Sign', icon: Camera },
          { to: '/live-translator', label: 'Live', icon: Radio },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold',
                  isActive ? 'text-[#2563EB]' : 'text-slate-500 dark:text-slate-400'
                )
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
