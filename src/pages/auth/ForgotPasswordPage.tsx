import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MailCheck, KeyRound } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button, usePageTitle } from '../../components/ui/CommonUI';
import { apiRequest } from '../../lib/api';

export function ForgotPasswordPage() {
  usePageTitle('Forgot Password');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sentMsg, setSentMsg] = useState('');
  const [previewToken, setPreviewToken] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSentMsg('');
    setPreviewToken('');
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ message: string; previewResetToken?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setSentMsg(res.message);
      if (res.previewResetToken) setPreviewToken(res.previewResetToken);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not process reset request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[70vh] bg-[#F7FBFA] py-12 px-4 flex items-center justify-center">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#DCEBE8] p-7 sm:p-8 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-[#E8F7F4] text-[#087F78] flex items-center justify-center mb-4">
            <KeyRound className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-[#263B46]">Reset Your Password</h1>
          <p className="text-sm text-[#5B6B74] mt-1">
            Enter your account email and we will issue a password reset link. (Note: Demo accounts cannot reset passwords.)
          </p>

          {error && (
            <div role="alert" className="mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
              {error}
            </div>
          )}

          {sentMsg ? (
            <div className="mt-5 rounded-xl border border-[#CBEBE4] bg-[#E8F7F4] p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#087F78] font-semibold text-sm">
                <MailCheck className="w-5 h-5 shrink-0" />
                <span>Reset Request Processed</span>
              </div>
              <p className="text-sm text-[#263B46]">{sentMsg}</p>
              {previewToken && (
                <div className="rounded-lg bg-white border border-[#DCEBE8] p-3 text-xs space-y-2">
                  <p className="text-[#5B6B74]">Local preview (no SMTP server configured):</p>
                  <Link
                    to={`/reset-password?token=${encodeURIComponent(previewToken)}`}
                    className="inline-block font-semibold text-[#087F78] underline"
                  >
                    Open Password Reset Page →
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="forgot-email" className="block text-sm font-semibold text-[#263B46] mb-1.5">
                  Email Address
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm text-[#263B46] min-h-[44px]"
                  placeholder="you@example.com"
                />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? 'Sending...' : 'Send Reset Link'}
              </Button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-[#5B6B74]">
            <Link to="/login" className="font-semibold text-[#087F78] hover:underline">
              Back to Log In
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
