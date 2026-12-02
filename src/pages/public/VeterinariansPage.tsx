import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, CalendarCheck, Clock } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button, SafeImage, usePageTitle } from '../../components/ui/CommonUI';
import { useAuth } from '../../context/AuthContext';
import { DAY_NAMES } from '../../lib/utils';

export function VeterinariansPage() {
  usePageTitle('Veterinarians');
  const { publicVets, user } = useAuth();
  const navigate = useNavigate();

  const handleBookWithVet = (vetId: string) => {
    const target = `/dashboard/owner/appointments?book=1&vetId=${vetId}`;
    if (user?.role === 'owner') {
      navigate(target);
    } else if (user) {
      navigate('/demo');
    } else {
      navigate(`/login?redirect=${encodeURIComponent(target)}`);
    }
  };

  return (
    <PublicLayout>
      <section className="bg-[#F7FBFA] border-b border-[#DCEBE8] py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold text-[#087F78]">Clinical Leadership</p>
          <h1 className="text-4xl font-bold text-[#263B46] mt-1">Our Veterinarians</h1>
          <p className="text-base text-[#5B6B74] mt-2 max-w-2xl">
            Meet our dedicated veterinary physicians and surgical specialists. Select any clinician to book an appointment directly with their open schedule.
          </p>
          <p className="text-xs text-[#5B6B74] mt-2">
            Clinician portraits shown below are sample/stock images used for demonstration.
          </p>
        </div>
      </section>

      <section className="py-12 lg:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {publicVets.map((vet) => (
            <article key={vet.id} className="rounded-2xl border border-[#DCEBE8] bg-white overflow-hidden flex flex-col">
              <div className="aspect-square bg-[#E8F7F4] relative overflow-hidden">
                <SafeImage
                  src={vet.photo_url}
                  alt={`${vet.full_name} — Sample clinician portrait`}
                  className="w-full h-full object-cover"
                  fallbackLabel={vet.full_name}
                />
                <span className="absolute bottom-3 right-3 bg-white/95 border border-[#DCEBE8] text-[#263B46] text-[11px] font-medium px-2.5 py-0.5 rounded-md">
                  Sample Portrait
                </span>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  <div>
                    <h2 className="text-xl font-bold text-[#263B46]">{vet.full_name}</h2>
                    <p className="text-sm font-semibold text-[#087F78] mt-0.5">{vet.specialization}</p>
                  </div>

                  <p className="text-sm text-[#5B6B74] leading-relaxed">{vet.bio}</p>

                  <div className="pt-2 space-y-1.5 text-xs text-[#5B6B74]">
                    <p className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-[#087F78] shrink-0" aria-hidden="true" />
                      <span>{vet.experience_years} years experience · {vet.qualifications}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#087F78] shrink-0" aria-hidden="true" />
                      <span>
                        Clinic days:{' '}
                        {vet.availability && vet.availability.length > 0
                          ? vet.availability.map((d) => DAY_NAMES[d.day_of_week]).join(', ')
                          : 'Mon–Fri'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[#DCEBE8] flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#5B6B74]">Consult fee</p>
                    <p className="text-base font-bold text-[#263B46] tabular-nums">BDT {vet.consultation_fee}</p>
                  </div>
                  <Button type="button" variant="primary" onClick={() => handleBookWithVet(vet.id)}>
                    <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                    Book with this Vet
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
}
