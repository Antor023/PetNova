import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { LayoutDashboard, PawPrint, CalendarCheck, FileHeart, Settings } from 'lucide-react';
import { DashboardLayout, type DashboardNavItem } from '../../../components/layout/DashboardLayout';
import { usePageTitle } from '../../../components/ui/CommonUI';

const OWNER_NAV: DashboardNavItem[] = [
  { label: 'Overview', to: '/dashboard/owner', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { label: 'My Pets', to: '/dashboard/owner/pets', icon: <PawPrint className="w-4 h-4" /> },
  { label: 'Appointments', to: '/dashboard/owner/appointments', icon: <CalendarCheck className="w-4 h-4" /> },
  { label: 'Medical Records', to: '/dashboard/owner/records', icon: <FileHeart className="w-4 h-4" /> },
  { label: 'Profile Settings', to: '/dashboard/owner/settings', icon: <Settings className="w-4 h-4" /> },
];

export function OwnerDashboardShell() {
  usePageTitle('Pet Owner Portal');
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <DashboardLayout
      title="Pet Owner Dashboard"
      roleLabel="Pet Owner Portal"
      navItems={OWNER_NAV}
      onDemoResetComplete={() => setRefreshKey((k) => k + 1)}
    >
      <Outlet key={refreshKey} />
    </DashboardLayout>
  );
}
