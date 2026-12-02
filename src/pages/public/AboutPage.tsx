import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, ShieldCheck, Microscope, Sparkles } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button, SafeImage, usePageTitle } from '../../components/ui/CommonUI';
import { useAuth } from '../../context/AuthContext';

export function AboutPage() {
  usePageTitle('About Us');
  const { publicVets } = useAuth();
  const navigate = useNavigate();

  return (
    <PublicLayout>
      <section className="bg-[#F7FBFA] border-b border-[#DCEBE8] py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-sm font-semibold text-[#087F78]">About PetNova</p>
            <h1 className="text-4xl font-bold text-[#263B46] [text-wrap:balance]">
              A New Era of Compassionate Veterinary Healthcare
            </h1>
            <p className="text-base text-[#5B6B74] leading-relaxed">
              PetNova – Pet Care &amp; Veterinary Hospital brings together fear-free clinical spaces, modern diagnostic laboratories, and transparent digital medical records so pet parents never feel in the dark about their companion’s health.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Button onClick={() => navigate('/services')}>Explore Our Services</Button>
              <Button variant="outline" onClick={() => navigate('/veterinarians')}>Meet the Veterinarians</Button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-[#DCEBE8] shadow-sm aspect-video bg-[#E8F7F4]">
              <SafeImage
                src="/src/assets/images/about_clinic_suite_1796143546318.jpg"
                alt="Bright sunlit PetNova veterinary hospital waiting lounge and glass examination rooms"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="rounded-2xl border border-[#DCEBE8] bg-[#E8F7F4]/50 p-7">
            <h2 className="text-xl font-bold text-[#263B46]">Our Mission</h2>
            <p className="text-sm text-[#5B6B74] mt-3 leading-relaxed">
              Deliver evidence-based, low-stress veterinary medicine paired with seamless digital access to appointments, prescriptions, and preventive care reminders for every pet family.
            </p>
          </div>
          <div className="rounded-2xl border border-[#DCEBE8] bg-[#FFF3E8]/60 p-7">
            <h2 className="text-xl font-bold text-[#263B46]">Our Vision</h2>
            <p className="text-sm text-[#5B6B74] mt-3 leading-relaxed">
              Set the benchmark for modern community animal hospitals where clinical excellence, pet comfort, and clear communication with pet owners work in harmony.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#F7FBFA] border-y border-[#DCEBE8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-[#263B46] mb-8">Core Values &amp; Clinical Facilities</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: <Heart className="w-5 h-5" />, title: 'Fear-Free Empathy', desc: 'Quiet cat-only rooms, warm exam mats, and gentle pacing for anxious pets.' },
              { icon: <Microscope className="w-5 h-5" />, title: 'In-House Diagnostics', desc: 'Same-day hematology, digital radiography, and dental imaging suites.' },
              { icon: <ShieldCheck className="w-5 h-5" />, title: 'Clinical Transparency', desc: 'Upfront price ranges, clear treatment plans, and shared visit summaries.' },
              { icon: <Sparkles className="w-5 h-5" />, title: 'Continuity of Care', desc: 'Unified records connecting owners, attending vets, and surgical specialists.' },
            ].map((v) => (
              <div key={v.title} className="bg-white rounded-2xl border border-[#DCEBE8] p-6">
                <div className="w-10 h-10 rounded-xl bg-[#E8F7F4] text-[#087F78] flex items-center justify-center mb-4">
                  {v.icon}
                </div>
                <h3 className="text-base font-semibold text-[#263B46]">{v.title}</h3>
                <p className="text-sm text-[#5B6B74] mt-2 leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-[#DCEBE8] aspect-[4/3] bg-[#E8F7F4]">
              <SafeImage
                src="/src/assets/images/wellness_pets_pair_1796143547518.jpg"
                alt="Healthy golden retriever dog and orange tabby cat sitting calmly in the PetNova wellness room"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-3xl font-bold text-[#263B46]">Why Pet Owners Trust PetNova</h2>
            <p className="text-sm sm:text-base text-[#5B6B74] leading-relaxed">
              Our {publicVets.length || 3} board-experienced clinicians collaborate across internal medicine, soft-tissue surgery, dentistry, and preventive wellness. Every visit generates structured digital notes and vaccine schedules accessible anytime from your owner dashboard.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Button onClick={() => navigate('/demo')}>Explore Interactive Demo</Button>
              <Button variant="outline" onClick={() => navigate('/contact')}>Contact Our Clinic</Button>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
