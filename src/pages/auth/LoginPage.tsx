import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, LogIn, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { PetNovaLogo } from '../../components/brand/PetNovaLogo';
import { Button, usePageTitle } from '../../components/ui/CommonUI';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getDashboardPath } from '../../lib/utils';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
  rememberMe: z.boolean().optional(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  usePageTitle('Log In');
  const { login, needsAdminSetup } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [showPass, setShowPass] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError('');
    try {
      const user = await login(values.email, values.password, Boolean(values.rememberMe));
      showToast(`Welcome back, ${user.full_name}`, 'success');
      const redirect = searchParams.get('redirect');
      if (redirect && redirect.startsWith('/')) {
        navigate(redirect, { replace: true });
      } else {
        navigate(getDashboardPath(user.role), { replace: true });
      }
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  return (
    <PublicLayout>
      <div className="min-h-[75vh] bg-[#F7FBFA] py-12 px-4 flex items-center justify-center">
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#DCEBE8] p-7 sm:p-8 shadow-xs">
          <div className="text-center mb-6">
            <div className="inline-flex justify-center mb-3">
              <PetNovaLogo variant="full" />
            </div>
            <h1 className="text-2xl font-bold text-[#263B46]">Welcome Back</h1>
            <p className="text-sm text-[#5B6B74] mt-1">Sign in to access your PetNova care portal.</p>
          </div>

          {serverError && (
            <div role="alert" className="mb-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-[#263B46] mb-1.5">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'login-email-err' : undefined}
                {...register('email')}
                className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm text-[#263B46] min-h-[44px]"
                placeholder="you@example.com"
              />
              {errors.email && (
                <p id="login-email-err" className="text-xs text-[#C93B2B] mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="block text-sm font-semibold text-[#263B46]">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-semibold text-[#087F78] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'login-pass-err' : undefined}
                  {...register('password')}
                  className="w-full rounded-lg border border-[#DCEBE8] pl-3.5 pr-11 py-2.5 text-sm text-[#263B46] min-h-[44px]"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#5B6B74] hover:text-[#263B46] cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p id="login-pass-err" className="text-xs text-[#C93B2B] mt-1">{errors.password.message}</p>
              )}
            </div>

            <div className="flex items-start gap-2.5">
              <input
                id="login-remember"
                type="checkbox"
                {...register('rememberMe')}
                className="mt-1 h-4 w-4 rounded border-[#DCEBE8] accent-[#087F78]"
              />
              <label htmlFor="login-remember" className="text-xs text-[#5B6B74] leading-relaxed">
                <span className="font-semibold text-[#263B46]">Remember me for 30 days</span> — keeps your HttpOnly session active across browser restarts.
              </label>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              <LogIn className="w-4 h-4" aria-hidden="true" />
              {isSubmitting ? 'Signing In...' : 'Log In'}
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#DCEBE8] space-y-3 text-center text-sm">
            <p className="text-[#5B6B74]">
              New pet parent?{' '}
              <Link to="/signup" className="font-semibold text-[#087F78] hover:underline">
                Create an account
              </Link>
            </p>
            <p className="text-xs text-[#5B6B74]">
              Instructor or reviewer?{' '}
              <Link to="/demo" className="font-semibold text-[#9E341F] hover:underline">
                Launch Demo Mode without credentials
              </Link>
            </p>
            {needsAdminSetup && (
              <div className="pt-2">
                <Link
                  to="/admin-setup"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#087F78] bg-[#E8F7F4] px-3 py-2 rounded-lg hover:bg-[#d5f0ea]"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  First-Run Setup: Claim Initial Administrator Account
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
