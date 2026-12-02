import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button, usePageTitle } from '../../components/ui/CommonUI';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

export function ResetPasswordPage() {
  usePageTitle('Reset Password');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [token, setToken] = useState(searchParams.get('token') ?? '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      setDone(true);
      showToast('Password updated successfully', 'success');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[70vh] bg-[#F7FBFA] py-12 px-4 flex items-center justify-center">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#DCEBE8] p-7 sm:p-8 shadow-xs">
          <h1 className="text-2xl font-bold text-[#263B46]">Choose a New Password</h1>
          <p className="text-sm text-[#5B6B74] mt-1">Enter your reset token and a new password.</p>

          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
              {error}
            </div>
          )}

          {done ? (
            <div className="mt-6 rounded-xl border border-[#CBEBE4] bg-[#E8F7F4] p-5 text-center space-y-3">
              <CheckCircle2 className="w-9 h-9 text-[#087F78] mx-auto" />
              <p className="text-sm font-semibold text-[#263B46]">Password updated successfully.</p>
              <Button onClick={() => navigate('/login')}>Proceed to Log In</Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="reset-token" className="block text-sm font-semibold text-[#263B46] mb-1.5">
                  Reset Token
                </label>
                <input
                  id="reset-token"
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm font-mono text-[#263B46] min-h-[44px]"
                />
              </div>
              <div>
                <label htmlFor="reset-pw" className="block text-sm font-semibold text-[#263B46] mb-1.5">
                  New Password
                </label>
                <input
                  id="reset-pw"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm text-[#263B46] min-h-[44px]"
                  placeholder="Minimum 8 characters"
                />
              </div>
              <div>
                <label htmlFor="reset-confirm" className="block text-sm font-semibold text-[#263B46] mb-1.5">
                  Confirm New Password
                </label>
                <input
                  id="reset-confirm"
                  type="password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm text-[#263B46] min-h-[44px]"
                />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? 'Updating...' : 'Update Password'}
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-[#5B6B74]">
            <Link to="/login" className="font-semibold text-[#087F78] hover:underline">Back to Log In</Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
