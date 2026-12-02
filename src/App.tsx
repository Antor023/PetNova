import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ErrorBoundary, Skeleton } from './components/ui/CommonUI';
import { getDashboardPath } from './lib/utils';
import type { UserRole } from './types';

// Public Pages
import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { ServicesPage } from './pages/public/ServicesPage';
import { VeterinariansPage } from './pages/public/VeterinariansPage';
import { ContactPage } from './pages/public/ContactPage';
import { DemoEntryPage } from './pages/public/DemoEntryPage';

// Auth & Error Pages
import { LoginPage } from './pages/auth/LoginPage';
import { SignupPage } from './pages/auth/SignupPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { AdminSetupPage } from './pages/auth/AdminSetupPage';
import { ForbiddenPage, NotFoundPage } from './pages/errors/ErrorPages';

// Pet Owner Dashboard
import { OwnerDashboardShell } from './pages/dashboard/owner/OwnerDashboardShell';
import { OwnerOverview } from './pages/dashboard/owner/OwnerOverview';
import { OwnerPets } from './pages/dashboard/owner/OwnerPets';
import { OwnerAppointments } from './pages/dashboard/owner/OwnerAppointments';
import { OwnerMedicalRecords } from './pages/dashboard/owner/OwnerMedicalRecords';
import { OwnerSettings } from './pages/dashboard/owner/OwnerSettings';

// Veterinarian Dashboard
import { VetDashboardShell } from './pages/dashboard/vet/VetDashboardShell';
import { VetOverview } from './pages/dashboard/vet/VetOverview';
import { VetAppointments } from './pages/dashboard/vet/VetAppointments';
import { VetPatients } from './pages/dashboard/vet/VetPatients';
import { VetAvailability } from './pages/dashboard/vet/VetAvailability';
import { VetProfile } from './pages/dashboard/vet/VetProfile';

// Administrator Dashboard
import { AdminDashboardShell } from './pages/dashboard/admin/AdminDashboardShell';
import { AdminOverview } from './pages/dashboard/admin/AdminOverview';
import {
  AdminUsersPage,
  AdminPetsPage,
  AdminVetsPage,
  AdminAppointmentsPage,
} from './pages/dashboard/admin/AdminModulesA';
import {
  AdminServicesPage,
  AdminMedicalRecordsPage,
  AdminContactMessagesPage,
  AdminHospitalSettingsPage,
} from './pages/dashboard/admin/AdminModulesB';

function FullPageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7FBFA] p-6">
      <div className="w-full max-w-md space-y-4">
        <Skeleton className="h-8 w-48 mx-auto" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    </div>
  );
}

function GuestOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  if (user) return <Navigate to={getDashboardPath(user.role)} replace />;
  return <>{children}</>;
}

function ProtectedRoleRoute({ allowedRole, children }: { allowedRole: UserRole; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageLoader />;
  if (!user) {
    const intended = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(intended)}`} replace />;
  }
  if (user.role !== allowedRole) {
    return <ForbiddenPage />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Website */}
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/veterinarians" element={<VeterinariansPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/demo" element={<DemoEntryPage />} />

              {/* Auth Routes */}
              <Route path="/login" element={<GuestOnlyRoute><LoginPage /></GuestOnlyRoute>} />
              <Route path="/signup" element={<GuestOnlyRoute><SignupPage /></GuestOnlyRoute>} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/admin-setup" element={<AdminSetupPage />} />

              {/* Pet Owner Dashboard */}
              <Route
                path="/dashboard/owner"
                element={
                  <ProtectedRoleRoute allowedRole="owner">
                    <OwnerDashboardShell />
                  </ProtectedRoleRoute>
                }
              >
                <Route index element={<OwnerOverview />} />
                <Route path="pets" element={<OwnerPets />} />
                <Route path="appointments" element={<OwnerAppointments />} />
                <Route path="records" element={<OwnerMedicalRecords />} />
                <Route path="settings" element={<OwnerSettings />} />
              </Route>

              {/* Veterinarian Dashboard */}
              <Route
                path="/dashboard/vet"
                element={
                  <ProtectedRoleRoute allowedRole="vet">
                    <VetDashboardShell />
                  </ProtectedRoleRoute>
                }
              >
                <Route index element={<VetOverview />} />
                <Route path="appointments" element={<VetAppointments />} />
                <Route path="patients" element={<VetPatients />} />
                <Route path="availability" element={<VetAvailability />} />
                <Route path="profile" element={<VetProfile />} />
              </Route>

              {/* Administrator Dashboard */}
              <Route
                path="/dashboard/admin"
                element={
                  <ProtectedRoleRoute allowedRole="admin">
                    <AdminDashboardShell />
                  </ProtectedRoleRoute>
                }
              >
                <Route index element={<AdminOverview />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="pets" element={<AdminPetsPage />} />
                <Route path="veterinarians" element={<AdminVetsPage />} />
                <Route path="appointments" element={<AdminAppointmentsPage />} />
                <Route path="services" element={<AdminServicesPage />} />
                <Route path="records" element={<AdminMedicalRecordsPage />} />
                <Route path="messages" element={<AdminContactMessagesPage />} />
                <Route path="settings" element={<AdminHospitalSettingsPage />} />
              </Route>

              {/* Errors */}
              <Route path="/403" element={<ForbiddenPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
