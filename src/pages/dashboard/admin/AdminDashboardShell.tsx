import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  PawPrint,
  Stethoscope,
  CalendarCheck,
  BriefcaseMedical,
  FileHeart,
  Mail,
  Building2,
} from 'lucide-react';
import { DashboardLayout, type DashboardNavItem } from '../../../components/layout/DashboardLayout';
import { usePageTitle } from '../../../components/ui/CommonUI';

const ADMIN_NAV: DashboardNavItem[] = [
  { label: 'Overview', to: '/dashboard/admin', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { label: 'Users', to: '/dashboard/admin/users', icon: <Users className="w-4 h-4" /> },
  { label: 'Pets', to: '/dashboard/admin/pets', icon: <PawPrint className="w-4 h-4" /> },
  { label: 'Veterinarians', to: '/dashboard/admin/veterinarians', icon: <Stethoscope className="w-4 h-4" /> },
  { label: 'Appointments', to: '/dashboard/admin/appointments', icon: <CalendarCheck className="w-4 h-4" /> },
  { label: 'Services', to: '/dashboard/admin/services', icon: <BriefcaseMedical className="w-4 h-4" /> },
  { label: 'Medical Records', to: '/dashboard/admin/records', icon: <FileHeart className="w-4 h-4" /> },
  { label: 'Contact Messages', to: '/dashboard/admin/messages', icon: <Mail className="w-4 h-4" /> },
  { label: 'Hospital Info', to: '/dashboard/admin/settings', icon: <Building2 className="w-4 h-4" /> },
];

export function AdminDashboardShell() {
  usePageTitle('Administrator Portal');
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <DashboardLayout
      title="Administrator Dashboard"
      roleLabel="Hospital Operations & Administration"
      navItems={ADMIN_NAV}
      onDemoResetComplete={() => setRefreshKey((k) => k + 1)}
    >
      <Outlet key={refreshKey} />
    </DashboardLayout>
  );
}
