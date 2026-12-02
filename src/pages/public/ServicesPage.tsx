import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Clock, CalendarCheck, Info } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button, Modal, ServiceIcon, usePageTitle } from '../../components/ui/CommonUI';
import { useAuth } from '../../context/AuthContext';
import type { ServiceItem } from '../../types';

export function ServicesPage() {
  usePageTitle('Services');
  const { publicServices, user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return publicServices;
    return publicServices.filter(
      (s) => s.name.toLowerCase().includes(q) || s.short_description.toLowerCase().includes(q)
    );
  }, [publicServices, query]);

  const handleBookService = (serviceId: string) => {
    const target = `/dashboard/owner/appointments?book=1&serviceId=${serviceId}`;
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-sm font-semibold text-[#087F78]">Clinical Care Menu</p>
            <h1 className="text-4xl font-bold text-[#263B46] mt-1">Veterinary Services</h1>
            <p className="text-base text-[#5B6B74] mt-2 max-w-2xl">
              Transparent fee estimates, clear appointment durations, and fear-free care protocols across every department.
            </p>
          </div>
          <div className="w-full md:w-80">
            <label htmlFor="service-search" className="sr-only">Search services</label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#5B6B74] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="service-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search services (e.g. Dental, Vaccine)"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#DCEBE8] bg-white text-sm text-[#263B46] min-h-[44px]"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-12 lg:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((svc) => (
              <article
                key={svc.id}
                className="rounded-2xl border border-[#DCEBE8] bg-white p-6 flex flex-col justify-between hover:border-[#159D91] transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-[#E8F7F4] text-[#087F78] flex items-center justify-center shrink-0">
                      <ServiceIcon name={svc.icon_name} className="w-6 h-6" />
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-[#087F78] tabular-nums">
                        BDT {svc.price_min} – {svc.price_max}
                      </p>
                      <p className="inline-flex items-center gap-1 text-xs text-[#5B6B74] mt-0.5 tabular-nums">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {svc.duration_minutes} min
                      </p>
                    </div>
                  </div>
                  <h2 className="text-xl font-bold text-[#263B46]">{svc.name}</h2>
                  <p className="text-sm text-[#5B6B74] mt-2 leading-relaxed">{svc.short_description}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#DCEBE8] flex items-center gap-2.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => setSelectedService(svc)}
                  >
                    <Info className="w-4 h-4" aria-hidden="true" />
                    Learn More
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleBookService(svc.id)}
                  >
                    <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                    Book This Service
                  </Button>
                </div>
              </article>
            ))}
          </div>
          {filtered.length === 0 && (
            <p className="text-center text-sm text-[#5B6B74] py-12">
              No services match “{query}”. Clear your search to view all {publicServices.length} offerings.
            </p>
          )}
        </div>
      </section>

      <Modal
        open={Boolean(selectedService)}
        onClose={() => setSelectedService(null)}
        title={selectedService?.name ?? 'Service Details'}
        description={
          selectedService
            ? `Estimated fee: BDT ${selectedService.price_min} – ${selectedService.price_max} · Typical duration: ${selectedService.duration_minutes} minutes`
            : undefined
        }
      >
        {selectedService && (
          <div className="space-y-5 text-sm">
            <div>
              <h3 className="font-semibold text-[#263B46]">Overview</h3>
              <p className="text-[#5B6B74] mt-1 leading-relaxed">{selectedService.full_description}</p>
            </div>
            <div className="rounded-xl bg-[#E8F7F4] border border-[#CBEBE4] p-4">
              <h3 className="font-semibold text-[#087F78]">What to Expect</h3>
              <p className="text-[#263B46] mt-1 leading-relaxed">{selectedService.what_to_expect}</p>
            </div>
            <div className="rounded-xl bg-[#FFF3E8] border border-[#F6CFA8] p-4">
              <h3 className="font-semibold text-[#9E341F]">Preparation Tips</h3>
              <p className="text-[#263B46] mt-1 leading-relaxed">{selectedService.prep_tips}</p>
            </div>
            <div className="pt-2 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setSelectedService(null)}>Close</Button>
              <Button onClick={() => handleBookService(selectedService.id)}>Book This Service</Button>
            </div>
          </div>
        )}
      </Modal>
    </PublicLayout>
  );
}
