import React, { useState, useEffect, useCallback } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Bell,
  LogOut,
  RotateCcw,
  Sparkles,
  CheckCheck,
  ExternalLink,
} from 'lucide-react';
import { PetNovaLogo } from '../brand/PetNovaLogo';
import { Button } from '../ui/CommonUI';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import { getDashboardPath } from '../../lib/utils';
import type { NotificationItem, UserRole } from '../../types';

export interface DashboardNavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  end?: boolean;
}

interface DashboardLayoutProps {
  title: string;
  roleLabel: string;
  navItems: DashboardNavItem[];
  children: React.ReactNode;
  onDemoResetComplete?: () => void;
}

const ROLE_TOURS: Record<UserRole, string> = {
  owner: 'Welcome to the Pet Owner Demo! Try adding a new pet, booking an appointment with live slot validation, or reviewing Barnaby’s medical & vaccination history.',
  vet: 'Welcome to the Veterinarian Demo! View today’s schedule, update appointment statuses, add clinical consultation notes & prescriptions, or adjust weekly clinic hours.',
  admin: 'Welcome to the Administrator Demo! Inspect live analytics charts, manage users/pets/vets/services, review contact inquiries, or edit sandbox hospital settings.',
};

export function DashboardLayout({
  title,
  roleLabel,
  navItems,
  children,
  onDemoResetComplete,
}: DashboardLayoutProps) {
  const { user, demoLogin, resetDemo, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [resettingDemo, setResettingDemo] = useState(false);
  const [tourDismissed, setTourDismissed] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const data = await apiRequest<{ notifications: NotificationItem[] }>('/api/notifications');
      setNotifications(data.notifications);
    } catch {
      // ignore transient notification load failure
    }
  }, [user]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const unreadCount = notifications.filter((n) => n.is_read === 0).length;

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    } catch {
      showToast('Could not mark notifications as read', 'error');
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)));
    } catch {
      // ignore
    }
  };

  const handleSwitchDemoRole = async (targetRole: UserRole) => {
    if (!user || targetRole === user.role) return;
    setSwitchingRole(true);
    try {
      const nextUser = await demoLogin(targetRole);
      showToast(`Switched to ${targetRole === 'owner' ? 'Pet Owner' : targetRole === 'vet' ? 'Veterinarian' : 'Administrator'} Demo`, 'success');
      setTourDismissed(false);
      navigate(getDashboardPath(nextUser.role));
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to switch role', 'error');
    } finally {
      setSwitchingRole(false);
    }
  };

  const handleResetDemo = async () => {
    setResettingDemo(true);
    try {
      await resetDemo();
      showToast('Demo sandbox restored to initial sample state', 'success');
      await loadNotifications();
      onDemoResetComplete?.();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to reset demo data', 'error');
    } finally {
      setResettingDemo(false);
    }
  };

  const handleExitDemoOrLogout = async () => {
    await logout();
    showToast(user?.is_demo === 1 ? 'Exited Demo Mode' : 'Signed out safely', 'info');
    navigate('/');
  };

  if (!user) return null;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#DCEBE8]">
      <div className="h-16 px-5 border-b border-[#DCEBE8] flex items-center justify-between">
        <Link to="/" aria-label="PetNova Public Home">
          <PetNovaLogo variant="full" />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-2 rounded-lg text-[#5B6B74] hover:bg-[#F7FBFA]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-5 py-4 border-b border-[#DCEBE8] bg-[#F7FBFA]">
        <p className="text-xs font-semibold text-[#087F78]">{roleLabel}</p>
        <p className="text-sm font-semibold text-[#263B46] truncate mt-0.5">{user.full_name}</p>
        <p className="text-xs text-[#5B6B74] truncate">{user.email}</p>
      </div>

      <nav aria-label="Dashboard navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium min-h-[44px] transition-colors ${
                isActive
                  ? 'bg-[#E8F7F4] text-[#087F78] font-semibold'
                  : 'text-[#263B46] hover:bg-[#F7FBFA] hover:text-[#087F78]'
              }`
            }
          >
            <span className="shrink-0">{item.icon}</span>
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-[#DCEBE8] space-y-1.5">
        <Link
          to="/"
          className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#5B6B74] hover:bg-[#F7FBFA] hover:text-[#263B46] min-h-[44px]"
        >
          <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Public Website</span>
        </Link>
        <button
          type="button"
          onClick={handleExitDemoOrLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-semibold text-[#9E341F] hover:bg-[#FFF3E8] min-h-[44px] cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{user.is_demo === 1 ? 'Exit Demo Mode' : 'Log Out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7FBFA] text-[#263B46]">
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#087F78] focus:text-white focus:rounded-lg focus:font-semibold"
      >
        Skip to dashboard content
      </a>

      {/* Persistent Demo Mode Banner (rendered ONLY when authenticated in Demo Mode) */}
      {user.is_demo === 1 && (
        <div
          role="region"
          aria-label="Demo Mode Controls"
          className="sticky top-0 z-40 bg-[#FFF3E8] border-b border-[#F6CFA8] px-4 sm:px-6 py-2.5"
        >
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#087F78] text-white text-xs font-semibold shrink-0">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Demo Mode
              </span>
              <p className="text-xs sm:text-sm font-medium text-[#263B46] truncate">
                Exploring isolated sample data. Changes stay in the demo sandbox and reset every 24h.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="demo-role-switcher" className="text-xs font-semibold text-[#263B46]">
                Switch Role:
              </label>
              <select
                id="demo-role-switcher"
                value={user.role}
                disabled={switchingRole}
                onChange={(e) => void handleSwitchDemoRole(e.target.value as UserRole)}
                className="rounded-lg border border-[#DCEBE8] bg-white px-3 py-1.5 text-xs font-semibold text-[#263B46] min-h-[38px]"
              >
                <option value="owner">Pet Owner Demo</option>
                <option value="vet">Veterinarian Demo</option>
                <option value="admin">Administrator Demo</option>
              </select>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetDemo}
                disabled={resettingDemo}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {resettingDemo ? 'Resetting...' : 'Reset Demo Data'}
              </Button>

              <Button
                type="button"
                variant="demo"
                size="sm"
                onClick={handleExitDemoOrLogout}
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Exit Demo
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 flex min-w-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-64 shrink-0">{sidebarContent}</aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-[#263B46]/40" onClick={() => setSidebarOpen(false)} />
            <aside className="relative w-72 max-w-[85vw] h-full z-10">{sidebarContent}</aside>
          </div>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 bg-white border-b border-[#DCEBE8] px-4 sm:px-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open dashboard menu"
                className="lg:hidden p-2 rounded-lg text-[#263B46] hover:bg-[#E8F7F4] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#5B6B74] truncate">{roleLabel}</p>
                <h1 className="text-lg sm:text-xl font-bold text-[#263B46] truncate">{title}</h1>
              </div>
            </div>

            <div className="relative flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={`Notifications (${unreadCount} unread)`}
                aria-expanded={notifOpen}
                className="relative p-2.5 rounded-lg border border-[#DCEBE8] bg-white hover:bg-[#E8F7F4] text-[#263B46] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 min-w-[20px] h-5 rounded-full bg-[#C93B2B] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-14 w-80 sm:w-96 bg-white rounded-xl border border-[#DCEBE8] shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#DCEBE8] bg-[#F7FBFA] flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#263B46]">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#087F78] hover:underline cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#DCEBE8]">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-sm text-[#5B6B74] text-center">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => void handleMarkRead(n.id)}
                          className={`w-full text-left p-3.5 hover:bg-[#F7FBFA] transition-colors cursor-pointer ${
                            n.is_read === 0 ? 'bg-[#E8F7F4]/45' : 'bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#263B46]">{n.title}</span>
                            {n.is_read === 0 && (
                              <span className="text-[11px] font-semibold text-[#087F78]">New</span>
                            )}
                          </div>
                          <p className="text-xs text-[#5B6B74] mt-1">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </header>

          <main id="dashboard-main" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            {user.is_demo === 1 && !tourDismissed && (
              <div className="mb-6 rounded-xl border border-[#CBEBE4] bg-[#E8F7F4] px-4 py-3 flex items-start justify-between gap-4">
                <p className="text-sm text-[#263B46]">
                  <strong className="font-semibold text-[#087F78]">Quick Tour:</strong> {ROLE_TOURS[user.role]}
                </p>
                <button
                  type="button"
                  onClick={() => setTourDismissed(true)}
                  aria-label="Dismiss quick tour"
                  className="text-xs font-semibold text-[#087F78] hover:underline shrink-0 py-1 px-2 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
