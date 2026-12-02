import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { LayoutDashboard, CalendarCheck, PawPrint, Clock, UserCog } from 'lucide-react';
import { DashboardLayout, type DashboardNavItem } from '../../../components/layout/DashboardLayout';
import { usePageTitle } from '../../../components/ui/CommonUI';

const VET_NAV: DashboardNavItem[] = [
  { label: 'Overview & Calendar', to: '/dashboard/vet', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
  { label: 'Appointments', to: '/dashboard/vet/appointments', icon: <CalendarCheck className="w-4 h-4" /> },
  { label: 'Assigned Patients', to: '/dashboard/vet/patients', icon: <PawPrint className="w-4 h-4" /> },
  { label: 'Weekly Availability', to: '/dashboard/vet/availability', icon: <Clock className="w-4 h-4" /> },
  { label: 'Clinician Profile', to: '/dashboard/vet/profile', icon: <UserCog className="w-4 h-4" /> },
];

export function VetDashboardShell() {
  usePageTitle('Veterinarian Portal');
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <DashboardLayout
      title="Veterinarian Dashboard"
      roleLabel="Veterinarian Clinical Portal"
      navItems={VET_NAV}
      onDemoResetComplete={() => setRefreshKey((k) => k + 1)}
    >
      <Outlet key={refreshKey} />
    </DashboardLayout>
  );
}
