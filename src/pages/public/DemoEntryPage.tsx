import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PawPrint, Stethoscope, ShieldCheck, ArrowRight, Sparkles, Lock } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button, usePageTitle } from '../../components/ui/CommonUI';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getDashboardPath } from '../../lib/utils';
import type { UserRole } from '../../types';

const DEMO_ROLES: Array<{
  role: UserRole;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  icon: React.ReactNode;
}> = [
  {
    role: 'owner',
    title: 'Pet Owner Demo',
    subtitle: 'Sample Owner · Maya Lin',
    description: 'Manage pet profiles, book or reschedule appointments against real vet slots, and inspect medical & vaccination records.',
    highlights: ['4 sample pets (dog, cat, rabbit, corgi)', 'Live slot-checked appointment booking', 'Read-only diagnoses & vaccine schedule'],
    icon: <PawPrint className="w-6 h-6" aria-hidden="true" />,
  },
  {
    role: 'vet',
    title: 'Veterinarian Demo',
    subtitle: 'Sample Clinician · Dr. Tasmiah Rahman, DVM',
    description: 'Review today’s clinic schedule, update appointment statuses, record consultation notes & prescriptions, and manage weekly hours.',
    highlights: ['Day / Week / Month clinic calendar', 'Assigned-patient medical chart access', 'Prescriptions & vaccination authoring'],
    icon: <Stethoscope className="w-6 h-6" aria-hidden="true" />,
  },
  {
    role: 'admin',
    title: 'Administrator Demo',
    subtitle: 'Sample Admin · Jordan Brooks',
    description: 'Oversee hospital metrics with live Recharts analytics and manage users, pets, vets, appointments, services, and messages.',
    highlights: ['30+ realistic demo appointments & analytics', 'Full CRUD with search, filter, sort & pagination', 'Isolated sandbox hospital settings'],
    icon: <ShieldCheck className="w-6 h-6" aria-hidden="true" />,
  },
];

export function DemoEntryPage() {
  usePageTitle('Explore Demo');
  const { demoLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [loadingRole, setLoadingRole] = useState<UserRole | null>(null);

  const handleEnterDemo = async (role: UserRole) => {
    setLoadingRole(role);
    try {
      const user = await demoLogin(role);
      showToast(`Entered ${role === 'owner' ? 'Pet Owner' : role === 'vet' ? 'Veterinarian' : 'Administrator'} Demo`, 'success');
      navigate(getDashboardPath(user.role));
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to start demo session', 'error');
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <PublicLayout>
      <section className="bg-gradient-to-b from-[#F7FBFA] to-white py-14 lg:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#087F78] mb-3">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              Interactive PetNova Sandbox · No Credentials Required
            </div>
            <h1 className="text-4xl font-bold text-[#263B46] [text-wrap:balance]">
              Explore Any Hospital Role in One Click
            </h1>
            <p className="mt-3 text-base text-[#5B6B74] leading-relaxed">
              Choose a role below to sign into a real, isolated Demo Mode session. All data is pre-populated sample content flagged for sandbox isolation—you can test bookings, status updates, and charts freely without affecting production records.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {DEMO_ROLES.map((card) => (
              <div
                key={card.role}
                className="rounded-2xl border border-[#DCEBE8] bg-white p-6 flex flex-col justify-between shadow-xs hover:border-[#159D91] transition-colors"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-[#E8F7F4] text-[#087F78] flex items-center justify-center mb-4">
                    {card.icon}
                  </div>
                  <p className="text-xs font-semibold text-[#087F78]">{card.subtitle}</p>
                  <h2 className="text-xl font-bold text-[#263B46] mt-1">{card.title}</h2>
                  <p className="text-sm text-[#5B6B74] mt-2 leading-relaxed">{card.description}</p>

                  <ul className="mt-4 pt-4 border-t border-[#DCEBE8] space-y-2 text-xs text-[#263B46]">
                    {card.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <span className="text-[#087F78] font-bold">·</span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  className="mt-6 w-full"
                  disabled={loadingRole !== null}
                  onClick={() => void handleEnterDemo(card.role)}
                >
                  {loadingRole === card.role ? 'Launching Dashboard...' : `Enter ${card.title}`}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-xl border border-[#DCEBE8] bg-[#F7FBFA] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#5B6B74]">
            <Lock className="w-5 h-5 text-[#087F78] shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <strong className="text-[#263B46]">Server-Side Authentication &amp; Data Isolation:</strong> Demo login authenticates server-side into pre-seeded sandbox accounts with zero demo passwords in client JavaScript. Demo sessions cannot view or alter production records, and you can switch roles or reset sandbox data anytime from the top Demo Mode banner.
            </p>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
