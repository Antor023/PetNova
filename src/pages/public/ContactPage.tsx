import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MapPin, Phone, Mail, Clock, ShieldAlert, CheckCircle2, Send } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button, usePageTitle } from '../../components/ui/CommonUI';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';

const contactSchema = z.object({
  name: z.string().min(2, 'Please enter your full name (at least 2 characters).'),
  email: z.string().email('Please enter a valid email address.'),
  subject: z.string().min(3, 'Please enter a subject (at least 3 characters).'),
  message: z.string().min(10, 'Please enter a message of at least 10 characters.'),
  website: z.string().optional(),
});

type ContactFormValues = z.infer<typeof contactSchema>;

function getBangladeshMapCoords(address?: string): { lat: number; lon: number; label: string } {
  const addr = (address ?? '').toLowerCase();
  if (addr.includes('1207') || addr.includes('mohammadpur')) {
    return { lat: 23.7628, lon: 90.3635, label: 'Dhaka 1207, Bangladesh' };
  }
  if (addr.includes('dhanmondi') || addr.includes('1209') || addr.includes('1205')) {
    return { lat: 23.7465, lon: 90.3742, label: 'Dhanmondi, Dhaka, Bangladesh' };
  }
  if (addr.includes('gulshan') || addr.includes('1212')) {
    return { lat: 23.7925, lon: 90.4078, label: 'Gulshan, Dhaka, Bangladesh' };
  }
  if (addr.includes('banani') || addr.includes('1213')) {
    return { lat: 23.7937, lon: 90.4066, label: 'Banani, Dhaka, Bangladesh' };
  }
  if (addr.includes('uttara')) {
    return { lat: 23.8759, lon: 90.3795, label: 'Uttara, Dhaka, Bangladesh' };
  }
  if (addr.includes('mirpur')) {
    return { lat: 23.8223, lon: 90.3654, label: 'Mirpur, Dhaka, Bangladesh' };
  }
  if (addr.includes('chattogram') || addr.includes('chittagong')) {
    return { lat: 22.3569, lon: 91.7832, label: 'Chattogram, Bangladesh' };
  }
  if (addr.includes('sylhet')) {
    return { lat: 24.8949, lon: 91.8687, label: 'Sylhet, Bangladesh' };
  }
  if (addr.includes('rajshahi')) {
    return { lat: 24.3745, lon: 88.6042, label: 'Rajshahi, Bangladesh' };
  }
  if (addr.includes('khulna')) {
    return { lat: 22.8456, lon: 89.5403, label: 'Khulna, Bangladesh' };
  }
  return { lat: 23.7465, lon: 90.3742, label: 'Dhanmondi, Dhaka, Bangladesh' };
}

export function ContactPage() {
  usePageTitle('Contact Us');
  const { hospitalSettings } = useAuth();
  const mapCoords = getBangladeshMapCoords(hospitalSettings?.address);
  const bbox = `${(mapCoords.lon - 0.02).toFixed(4)},${(mapCoords.lat - 0.015).toFixed(4)},${(mapCoords.lon + 0.02).toFixed(4)},${(mapCoords.lat + 0.015).toFixed(4)}`;
  const mapEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${mapCoords.lat},${mapCoords.lon}`;
  const mapExternalUrl = `https://www.openstreetmap.org/?mlat=${mapCoords.lat}&mlon=${mapCoords.lon}#map=14/${mapCoords.lat}/${mapCoords.lon}`;
  const { showToast } = useToast();
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', subject: '', message: '', website: '' },
  });

  const onSubmit = async (values: ContactFormValues) => {
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      setSubmitted(true);
      reset();
      showToast('Message sent successfully', 'success', 'Our hospital desk will follow up soon.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to send message', 'error');
    }
  };

  return (
    <PublicLayout>
      <section className="bg-[#F7FBFA] border-b border-[#DCEBE8] py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold text-[#087F78]">Get in Touch</p>
          <h1 className="text-4xl font-bold text-[#263B46] mt-1">Contact PetNova</h1>
          <p className="text-base text-[#5B6B74] mt-2 max-w-2xl">
            Questions about upcoming visits, vaccinations, or medical record transfers? Send our team a message or call our clinic desk directly.
          </p>
        </div>
      </section>

      <section className="py-12 lg:py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Contact Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-[#DCEBE8] bg-white p-6 sm:p-8">
              <h2 className="text-2xl font-bold text-[#263B46]">Send Us a Message</h2>
              <p className="text-sm text-[#5B6B74] mt-1">
                Messages are stored directly in our hospital care inbox and reviewed by our administrative team.
              </p>

              {submitted ? (
                <div className="mt-6 rounded-xl border border-[#CBEBE4] bg-[#E8F7F4] p-6 text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-[#087F78] mx-auto" />
                  <h3 className="text-lg font-bold text-[#263B46]">Thank You — Message Received</h3>
                  <p className="text-sm text-[#5B6B74]">
                    Our care coordinators have logged your inquiry and will respond within one business day.
                  </p>
                  <Button type="button" variant="outline" onClick={() => setSubmitted(false)}>
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
                  {/* Honeypot field for spam protection */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="contact-website">Website</label>
                    <input id="contact-website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contact-name" className="block text-sm font-semibold text-[#263B46] mb-1.5">
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? 'contact-name-err' : undefined}
                        {...register('name')}
                        className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm text-[#263B46] min-h-[44px]"
                        placeholder="Antor"
                      />
                      {errors.name && (
                        <p id="contact-name-err" className="text-xs text-[#C93B2B] mt-1">
                          {errors.name.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="contact-email" className="block text-sm font-semibold text-[#263B46] mb-1.5">
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? 'contact-email-err' : undefined}
                        {...register('email')}
                        className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm text-[#263B46] min-h-[44px]"
                        placeholder="antor@example.com"
                      />
                      {errors.email && (
                        <p id="contact-email-err" className="text-xs text-[#C93B2B] mt-1">
                          {errors.email.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="block text-sm font-semibold text-[#263B46] mb-1.5">
                      Subject
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      aria-invalid={Boolean(errors.subject)}
                      aria-describedby={errors.subject ? 'contact-subject-err' : undefined}
                      {...register('subject')}
                      className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm text-[#263B46] min-h-[44px]"
                      placeholder="Question about dental care or appointments"
                    />
                    {errors.subject && (
                      <p id="contact-subject-err" className="text-xs text-[#C93B2B] mt-1">
                        {errors.subject.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-sm font-semibold text-[#263B46] mb-1.5">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      aria-invalid={Boolean(errors.message)}
                      aria-describedby={errors.message ? 'contact-message-err' : undefined}
                      {...register('message')}
                      className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2.5 text-sm text-[#263B46]"
                      placeholder="How can our veterinary team help you and your pet?"
                    />
                    {errors.message && (
                      <p id="contact-message-err" className="text-xs text-[#C93B2B] mt-1">
                        {errors.message.message}
                      </p>
                    )}
                  </div>

                  <Button type="submit" size="lg" disabled={isSubmitting}>
                    <Send className="w-4 h-4" aria-hidden="true" />
                    {isSubmitting ? 'Sending Message...' : 'Send Message'}
                  </Button>
                </form>
              )}
            </div>
          </div>

          {/* Hospital Details & Map */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-[#DCEBE8] bg-[#F7FBFA] p-6 space-y-4">
              <h2 className="text-xl font-bold text-[#263B46]">Hospital Information</h2>
              <div className="space-y-3 text-sm text-[#263B46]">
                <p className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#087F78] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{hospitalSettings?.address ?? 'Dhanmondi, Dhaka'}</span>
                </p>
                <p className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-[#087F78] shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">{hospitalSettings?.phone ?? '01234567895'}</span>
                </p>
                <p className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-[#087F78] shrink-0" aria-hidden="true" />
                  <span>{hospitalSettings?.email ?? 'carepetnova-clinic@gmail.com'}</span>
                </p>
                <p className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#087F78] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{hospitalSettings?.opening_hours ?? 'Mon – Sat: 8:00 AM – 7:00 PM | Emergency Triage: 24/7'}</span>
                </p>
              </div>
              <div className="rounded-xl bg-[#FFF3E8] border border-[#F6CFA8] p-4 flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-[#9E341F] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-xs sm:text-sm">
                  <p className="font-bold text-[#9E341F]">24/7 Emergency Contact</p>
                  <p className="text-[#263B46] mt-0.5 tabular-nums font-semibold">
                    {hospitalSettings?.emergency_phone ?? '01765987415'}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#DCEBE8] overflow-hidden bg-[#E8F7F4]">
              <div className="h-64 w-full">
                <iframe
                  title={`PetNova Veterinary Hospital Location Map — ${mapCoords.label}`}
                  src={mapEmbedUrl}
                  className="w-full h-full border-0"
                  loading="lazy"
                />
              </div>
              <div className="px-4 py-2.5 bg-[#F7FBFA] border-t border-[#DCEBE8] flex items-center justify-between text-xs text-[#5B6B74]">
                <span>{mapCoords.label}</span>
                <a
                  href={mapExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#087F78] hover:underline"
                >
                  Open in OpenStreetMap
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
