import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, PawPrint } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button, usePageTitle } from '../../components/ui/CommonUI';
import { useAuth } from '../../context/AuthContext';
import { getDashboardPath } from '../../lib/utils';

export function ForbiddenPage() {
  usePageTitle('Not Authorized');
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <PublicLayout>
      <div className="min-h-[65vh] flex items-center justify-center px-4 py-16 bg-[#F7FBFA]">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#DCEBE8] p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#FFF3E8] text-[#9E341F] flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="font-mono text-sm font-bold text-[#9E341F]">403 · Not Authorized</p>
          <h1 className="text-2xl font-bold text-[#263B46] mt-1">Access Restricted</h1>
          <p className="text-sm text-[#5B6B74] mt-2 leading-relaxed">
            Your current account role does not have permission to open this portal.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {user && (
              <Button onClick={() => navigate(getDashboardPath(user.role))}>
                Go to My Dashboard
              </Button>
            )}
            <Button variant="outline" onClick={() => navigate('/')}>
              Return Home
            </Button>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

export function NotFoundPage() {
  usePageTitle('Page Not Found');
  const navigate = useNavigate();

  return (
    <PublicLayout>
      <div className="min-h-[65vh] flex items-center justify-center px-4 py-16 bg-[#F7FBFA]">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#DCEBE8] p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#E8F7F4] text-[#087F78] flex items-center justify-center mx-auto mb-4">
            <PawPrint className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="font-mono text-sm font-bold text-[#087F78]">404 · Page Not Found</p>
          <h1 className="text-2xl font-bold text-[#263B46] mt-1">We Couldn’t Find That Page</h1>
          <p className="text-sm text-[#5B6B74] mt-2 leading-relaxed">
            The route you followed may have moved or does not exist. Explore our services or head back to the PetNova home page.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button onClick={() => navigate('/')}>Return Home</Button>
            <Button variant="demo" onClick={() => navigate('/demo')}>Explore Demo</Button>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
