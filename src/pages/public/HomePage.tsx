import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  ShieldCheck,
  Clock,
  HeartHandshake,
  ChevronDown,
  PhoneCall,
  Sparkles,
  Star,
} from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button, SafeImage, ServiceIcon, usePageTitle } from '../../components/ui/CommonUI';
import { useAuth } from '../../context/AuthContext';
import { DAY_NAMES } from '../../lib/utils';

const FAQ_ITEMS = [
  {
    q: 'How do I book an appointment online at PetNova?',
    a: 'Click "Book an Appointment", sign in or create a free Pet Owner account, add your pet’s profile, then pick your service, preferred veterinarian, date, and an open time slot.',
  },
  {
    q: 'Can I reschedule or cancel an appointment if my plans change?',
    a: 'Yes. You can reschedule to any open slot or cancel directly from your Pet Owner Dashboard up to 2 hours before the scheduled appointment start time.',
  },
  {
    q: 'What types of pets do PetNova veterinarians treat?',
    a: 'We care for dogs, cats, rabbits, small mammals, and companion birds across preventive wellness, dentistry, surgery, diagnostics, and nutrition.',
  },
  {
    q: 'How can course instructors test all dashboards without creating accounts?',
    a: 'Use the "Explore Demo" button in the top navigation bar or below to launch an isolated Demo Mode session for Pet Owner, Veterinarian, or Administrator with one click.',
  },
];

export function HomePage() {
  usePageTitle('Home');
  const { user, hospitalSettings, publicServices, publicVets, testimonials, publicStats } = useAuth();
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleBookClick = (query = '') => {
    const target = `/dashboard/owner/appointments${query ? `?${query}` : '?book=1'}`;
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
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-[#F7FBFA] to-white border-b border-[#DCEBE8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#087F78] mb-3">
              PetNova – Pet Care &amp; Veterinary Hospital · A New Era of Pet Healthcare
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#263B46] leading-[1.12] [text-wrap:balance]">
              Compassionate Care for Every Paw.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#5B6B74] leading-relaxed max-w-xl">
              From routine checkups to specialized treatments, PetNova provides trusted veterinary care to keep your beloved companions healthy and happy.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Button type="button" variant="primary" size="lg" onClick={() => handleBookClick()}>
                <CalendarCheck className="w-5 h-5" aria-hidden="true" />
                Book an Appointment
              </Button>
              <Button type="button" variant="outline" size="lg" onClick={() => navigate('/services')}>
                Explore Our Services
              </Button>
            </div>

            <div className="mt-8 pt-6 border-t border-[#DCEBE8] grid grid-cols-3 gap-4 max-w-lg">
              <div>
                <p className="text-2xl font-bold text-[#087F78] tabular-nums">{publicStats?.visitsDelivered ?? '4,200'}+</p>
                <p className="text-xs text-[#5B6B74] mt-0.5">Visits completed</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#087F78] tabular-nums">{publicStats?.satisfactionRate ?? '99.2%'}</p>
                <p className="text-xs text-[#5B6B74] mt-0.5">Owner satisfaction</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-[#087F78] tabular-nums">24/7</p>
                <p className="text-xs text-[#5B6B74] mt-0.5">Emergency triage</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative flex">
            <div className="relative w-full rounded-2xl overflow-hidden border border-[#DCEBE8] bg-[#E8F7F4] shadow-sm min-h-[320px] lg:h-full">
              <SafeImage
                src="/src/assets/images/hero_vet_care_1796143545985.jpg"
                alt="Compassionate PetNova veterinarian gently examining a golden retriever dog in a sunlit clinic room"
                className="w-full h-full object-cover"
                eager
              />
              <div className="absolute bottom-4 left-4 right-4 sm:right-auto bg-white/95 backdrop-blur-sm border border-[#DCEBE8] rounded-xl px-4 py-3 shadow-sm max-w-xs">
                <p className="text-xs font-semibold text-[#087F78]">Fear-Free Certified Care</p>
                <p className="text-xs text-[#5B6B74] mt-0.5">Calm exam suites, transparent pricing, and instant digital records.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Overview */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-sm font-semibold text-[#087F78]">Comprehensive Care</p>
              <h2 className="text-3xl font-bold text-[#263B46] mt-1">Veterinary Services Under One Roof</h2>
            </div>
            <Link to="/services" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F78] hover:underline whitespace-nowrap shrink-0">
              View all {publicServices.length || 8} services
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {publicServices.slice(0, 4).map((svc, idx) => (
              <div
                key={svc.id}
                className={`rounded-2xl border border-[#DCEBE8] p-6 flex flex-col justify-between transition-colors hover:border-[#159D91] ${
                  idx === 0 ? 'bg-[#E8F7F4]/55' : 'bg-[#F7FBFA]'
                }`}
              >
                <div>
                  <div className="w-11 h-11 rounded-xl bg-white border border-[#DCEBE8] text-[#087F78] flex items-center justify-center mb-4">
                    <ServiceIcon name={svc.icon_name} className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-[#263B46]">{svc.name}</h3>
                  <p className="text-sm text-[#5B6B74] mt-2 leading-relaxed">{svc.short_description}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-[#DCEBE8] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#087F78] tabular-nums">
                    BDT {svc.price_min}–{svc.price_max}
                  </span>
                  <span className="text-[#5B6B74] tabular-nums">{svc.duration_minutes} min</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose PetNova + How It Works */}
      <section className="py-16 lg:py-20 bg-[#F7FBFA] border-y border-[#DCEBE8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-sm font-semibold text-[#087F78]">Why Choose PetNova</p>
              <h2 className="text-3xl font-bold text-[#263B46] mt-1">Designed Around Calm Visits and Clear Records</h2>
            </div>
            <div className="space-y-4">
              {[
                {
                  icon: <HeartHandshake className="w-5 h-5" />,
                  title: 'Low-Stress Handling',
                  text: 'Separate canine and feline waiting zones, warm exam mats, and unhurried appointments.',
                },
                {
                  icon: <ShieldCheck className="w-5 h-5" />,
                  title: 'Digital Health Continuity',
                  text: 'Every diagnosis, prescription, and vaccination reminder syncs directly to your Pet Owner portal.',
                },
                {
                  icon: <Clock className="w-5 h-5" />,
                  title: 'Real-Time Slot Availability',
                  text: 'Book exact open times with your preferred veterinarian—zero phone tag or double bookings.',
                },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-4 bg-white rounded-xl border border-[#DCEBE8] p-4">
                  <div className="w-10 h-10 rounded-lg bg-[#E8F7F4] text-[#087F78] flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#263B46]">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-[#5B6B74] mt-1">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="text-sm font-semibold text-[#087F78]">How It Works</p>
            <h2 className="text-3xl font-bold text-[#263B46] mt-1 mb-6">From Booking to Recovery in 4 Simple Steps</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { step: '01', title: 'Create Pet Profile', desc: 'Sign up as a Pet Owner and add your companion’s age, weight, and medical notes.' },
                { step: '02', title: 'Choose Service & Vet', desc: 'Pick the treatment you need and browse real-time open slots by specialist.' },
                { step: '03', title: 'Visit PetNova Clinic', desc: 'Check in to our bright, calm clinic for thorough diagnostics and compassionate care.' },
                { step: '04', title: 'Track Records Online', desc: 'Review consultation summaries, prescriptions, and upcoming vaccine due dates anytime.' },
              ].map((s) => (
                <div key={s.step} className="bg-white rounded-2xl border border-[#DCEBE8] p-5">
                  <span className="inline-block font-mono text-sm font-bold text-[#087F78] mb-2">{s.step}</span>
                  <h3 className="text-base font-semibold text-[#263B46]">{s.title}</h3>
                  <p className="text-sm text-[#5B6B74] mt-1.5 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Veterinarians */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-sm font-semibold text-[#087F78]">Veterinary Team</p>
              <h2 className="text-3xl font-bold text-[#263B46] mt-1">Meet Our Dedicated Clinicians</h2>
              <p className="text-xs text-[#5B6B74] mt-1">Note: Veterinarian portraits below are sample/stock images for demonstration.</p>
            </div>
            <Link to="/veterinarians" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087F78] hover:underline whitespace-nowrap shrink-0">
              Full veterinary directory
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {publicVets.slice(0, 3).map((vet) => (
              <div key={vet.id} className="rounded-2xl border border-[#DCEBE8] bg-white overflow-hidden flex flex-col">
                <div className="aspect-square bg-[#E8F7F4] relative overflow-hidden">
                  <SafeImage
                    src={vet.photo_url}
                    alt={`${vet.full_name} — Sample clinician portrait`}
                    className="w-full h-full object-cover"
                    fallbackLabel={vet.full_name}
                  />
                  <span className="absolute bottom-2.5 right-2.5 bg-white/95 text-[#263B46] border border-[#DCEBE8] rounded-md px-2 py-0.5 text-[11px] font-medium">
                    Sample Portrait
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-[#263B46]">{vet.full_name}</h3>
                    <p className="text-sm font-medium text-[#087F78] mt-0.5">{vet.specialization}</p>
                    <p className="text-xs text-[#5B6B74] mt-2">
                      {vet.experience_years} yrs experience · {vet.qualifications}
                    </p>
                    {vet.availability && vet.availability.length > 0 && (
                      <p className="text-xs text-[#5B6B74] mt-2">
                        Available: {vet.availability.map((d) => DAY_NAMES[d.day_of_week]).join(', ')}
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    className="mt-5 w-full"
                    onClick={() => handleBookClick(`book=1&vetId=${vet.id}`)}
                  >
                    Book with this Vet
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sample Testimonials + Emergency Care */}
      <section className="py-16 lg:py-20 bg-[#F7FBFA] border-y border-[#DCEBE8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
              <div>
                <p className="text-sm font-semibold text-[#087F78]">Sample Pet Parent Stories</p>
                <h2 className="text-3xl font-bold text-[#263B46] mt-1">Trusted by Local Companions</h2>
              </div>
              <p className="text-xs text-[#5B6B74]">Illustrative sample testimonials for demonstration</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((t) => (
                <blockquote key={t.id} className="bg-white rounded-2xl border border-[#DCEBE8] p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-1 text-[#FF8066] mb-3" aria-label={`${t.rating} out of 5 stars`}>
                      {Array.from({ length: t.rating }).map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-current" aria-hidden="true" />
                      ))}
                    </div>
                    <p className="text-sm text-[#263B46] leading-relaxed">“{t.quote}”</p>
                  </div>
                  <footer className="mt-5 pt-4 border-t border-[#DCEBE8]">
                    <p className="text-sm font-semibold text-[#263B46]">{t.author_name}</p>
                    <p className="text-xs text-[#5B6B74]">{t.pet_info}</p>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>

          {/* Emergency Banner */}
          <div className="rounded-2xl bg-[#FFF3E8] border border-[#F6CFA8] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[#9E341F]">24/7 Urgent &amp; Emergency Triage</p>
              <h3 className="text-2xl font-bold text-[#263B46]">Immediate Care When Every Minute Counts</h3>
              <p className="text-sm text-[#5B6B74] max-w-2xl">
                Experiencing sudden injury, breathing trouble, or toxin ingestion? Call our triage desk while on your way so our surgical and oxygen bay is prepared on arrival.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              <a
                href={`tel:${hospitalSettings?.emergency_phone ?? '01765987415'}`}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#087F78] text-white font-semibold hover:bg-[#066660] whitespace-nowrap"
              >
                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                <span className="tabular-nums">{hospitalSettings?.emergency_phone ?? '01765987415'}</span>
              </a>
              <Button type="button" variant="outline" onClick={() => navigate('/contact')}>
                Directions &amp; Hours
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Demo Mode Promo + FAQ */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 rounded-2xl bg-[#E8F7F4] border border-[#CBEBE4] p-7 sm:p-8">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#087F78] mb-3">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              Interactive Course Demo Mode
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#263B46]">Explore All Three Hospital Portals Instantly</h2>
            <p className="text-sm text-[#5B6B74] mt-3 leading-relaxed">
              Instructors and reviewers can step directly into the Pet Owner, Veterinarian, or Administrator dashboards in an isolated sample sandbox—no registration or credentials needed.
            </p>
            <Button type="button" variant="primary" size="lg" className="mt-6 w-full sm:w-auto" onClick={() => navigate('/demo')}>
              Explore Demo
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>

          <div className="lg:col-span-7">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#263B46] mb-6">Frequently Asked Questions</h2>
            <div className="divide-y divide-[#DCEBE8] border border-[#DCEBE8] rounded-2xl bg-white overflow-hidden">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${idx}`}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F7FBFA] cursor-pointer"
                    >
                      <span className="text-sm sm:text-base font-semibold text-[#263B46]">{item.q}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#087F78] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div id={`faq-panel-${idx}`} className="px-5 pb-4 text-sm text-[#5B6B74] leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <div className="rounded-2xl bg-[#087F78] text-white px-6 py-12 sm:px-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Ready to Schedule Your Pet’s Next Visit?</h2>
            <p className="text-sm sm:text-base text-[#E8F7F4] mt-2 max-w-xl">
              Book online in under two minutes or try our interactive hospital demo to preview your digital care portal.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => handleBookClick()}
            >
              Book an Appointment
            </Button>
            <Button
              type="button"
              variant="demo"
              size="lg"
              onClick={() => navigate('/demo')}
            >
              Explore Demo
            </Button>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
