import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { PetNovaLogo } from '../../components/brand/PetNovaLogo';
import { Button, usePageTitle } from '../../components/ui/CommonUI';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const signupSchema = z
  .object({
    full_name: z.string().min(2, 'Full name must be at least 2 characters.'),
    email: z.string().email('Enter a valid email address.'),
    phone: z.string().min(7, 'Enter a valid phone number.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirm_password: z.string().min(8, 'Confirm your password.'),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Passwords do not match.',
    path: ['confirm_password'],
  });

type SignupValues = z.infer<typeof signupSchema>;

export function SignupPage() {
  usePageTitle('Sign Up');
  const { signup } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [showPass, setShowPass] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { full_name: '', email: '', phone: '', password: '', confirm_password: '' },
  });

  const pwValue = watch('password') || '';
  const pwStrength =
    pwValue.length >= 12 && /[A-Z]/.test(pwValue) && /[0-9]/.test(pwValue)
      ? { label: 'Strong password', color: 'text-[#14532D]' }
      : pwValue.length >= 8
      ? { label: 'Fair — add uppercase letters & numbers for extra strength', color: 'text-[#087F78]' }
      : { label: 'Use at least 8 characters', color: 'text-[#5B6B74]' };

  const onSubmit = async (values: SignupValues) => {
    setServerError('');
    try {
      await signup({
        full_name: values.full_name,
        email: values.email,
        phone: values.phone,
        password: values.password,
      });
      showToast('Account created! Welcome to PetNova.', 'success');
      navigate('/dashboard/owner', { replace: true });
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Unable to register account.');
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
            <h1 className="text-2xl font-bold text-[#263B46]">Create Pet Owner Account</h1>
            <p className="text-sm text-[#5B6B74] mt-1">
              Manage your pets, book online appointments, and view vaccination records.
            </p>
          </div>

          {serverError && (
            <div role="alert" className="mb-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div>
              <label htmlFor="signup-name" className="block text-sm font-semibold text-[#263B46] mb-1.5">
                Full Name
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                aria-invalid={Boolean(errors.full_name)}
                aria-describedby={errors.full_name ? 'signup-name-err' : undefined}
                {...register('full_name')}
                className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm text-[#263B46] min-h-[44px]"
              />
              {errors.full_name && <p id="signup-name-err" className="text-xs text-[#C93B2B] mt-1">{errors.full_name.message}</p>}
            </div>

            <div>
              <label htmlFor="signup-email" className="block text-sm font-semibold text-[#263B46] mb-1.5">
                Email Address
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'signup-email-err' : undefined}
                {...register('email')}
                className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm text-[#263B46] min-h-[44px]"
                placeholder="you@example.com"
              />
              {errors.email && <p id="signup-email-err" className="text-xs text-[#C93B2B] mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="signup-phone" className="block text-sm font-semibold text-[#263B46] mb-1.5">
                Phone Number
              </label>
              <input
                id="signup-phone"
                type="tel"
                autoComplete="tel"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'signup-phone-err' : undefined}
                {...register('phone')}
                className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm text-[#263B46] min-h-[44px]"
                placeholder="+880 1712-345678"
              />
              {errors.phone && <p id="signup-phone-err" className="text-xs text-[#C93B2B] mt-1">{errors.phone.message}</p>}
            </div>

            <div>
              <label htmlFor="signup-password" className="block text-sm font-semibold text-[#263B46] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby="signup-pw-hint"
                  {...register('password')}
                  className="w-full rounded-lg border border-[#DCEBE8] pl-3.5 pr-11 py-2.5 text-sm text-[#263B46] min-h-[44px]"
                  placeholder="Create a strong password"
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
              <p id="signup-pw-hint" className={`text-xs mt-1 ${pwStrength.color}`}>{pwStrength.label}</p>
              {errors.password && <p className="text-xs text-[#C93B2B] mt-1">{errors.password.message}</p>}
            </div>

            <div>
              <label htmlFor="signup-confirm" className="block text-sm font-semibold text-[#263B46] mb-1.5">
                Confirm Password
              </label>
              <input
                id="signup-confirm"
                type={showPass ? 'text' : 'password'}
                autoComplete="new-password"
                aria-invalid={Boolean(errors.confirm_password)}
                aria-describedby={errors.confirm_password ? 'signup-confirm-err' : undefined}
                {...register('confirm_password')}
                className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm text-[#263B46] min-h-[44px]"
                placeholder="Re-enter password"
              />
              {errors.confirm_password && (
                <p id="signup-confirm-err" className="text-xs text-[#C93B2B] mt-1">{errors.confirm_password.message}</p>
              )}
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>

          <p className="mt-6 pt-5 border-t border-[#DCEBE8] text-center text-sm text-[#5B6B74]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#087F78] hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
