import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button, usePageTitle } from '../../components/ui/CommonUI';
import { apiRequest, setAccessToken } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export function AdminSetupPage() {
  usePageTitle('Initial Administrator Setup');
  const { needsAdminSetup, refreshUser, refreshPublic } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token?: string }>('/api/auth/admin-setup', {
        method: 'POST',
        body: JSON.stringify({ full_name: fullName, email, password }),
      });
      if (res.token) {
        setAccessToken(res.token);
      }
      await refreshUser();
      await refreshPublic();
      showToast('Initial Administrator account created', 'success');
      navigate('/dashboard/admin', { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to complete setup.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[70vh] bg-[#F7FBFA] py-12 px-4 flex items-center justify-center">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#DCEBE8] p-7 sm:p-8 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-[#E8F7F4] text-[#087F78] flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-[#263B46]">Initial Administrator Setup</h1>
          <p className="text-sm text-[#5B6B74] mt-1">
            Claim the initial production administrator account once. This endpoint locks permanently as soon as an administrator exists.
          </p>

          {!needsAdminSetup ? (
            <div className="mt-6 rounded-xl border border-[#DCEBE8] bg-[#F7FBFA] p-5 space-y-3 text-sm">
              <p className="font-semibold text-[#263B46]">Administrator setup is already locked.</p>
              <p className="text-[#5B6B74]">A production administrator account already exists. Please sign in or use Demo Mode.</p>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => navigate('/login')}>Log In</Button>
                <Button size="sm" variant="demo" onClick={() => navigate('/demo')}>Explore Demo</Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div role="alert" className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="adm-name" className="block text-sm font-semibold text-[#263B46] mb-1.5">Full Name</label>
                <input id="adm-name" type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm min-h-[44px]" />
              </div>
              <div>
                <label htmlFor="adm-email" className="block text-sm font-semibold text-[#263B46] mb-1.5">Administrator Email</label>
                <input id="adm-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm min-h-[44px]" />
              </div>
              <div>
                <label htmlFor="adm-pw" className="block text-sm font-semibold text-[#263B46] mb-1.5">Password (min 8 chars)</label>
                <input id="adm-pw" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm min-h-[44px]" />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? 'Provisioning...' : 'Create Initial Administrator'}
              </Button>
            </form>
          )}

          <p className="mt-5 text-center text-xs text-[#5B6B74]">
            <Link to="/" className="text-[#087F78] hover:underline">Return to Home</Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
