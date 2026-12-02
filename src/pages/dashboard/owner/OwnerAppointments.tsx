import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CalendarPlus, CalendarClock, XCircle, Eye, Clock } from 'lucide-react';
import { Button, ConfirmDialog, EmptyState, Modal, Skeleton, StatusBadge } from '../../../components/ui/CommonUI';
import { DatePickerInput } from '../../../components/ui/DatePickerInput';
import { useToast } from '../../../context/ToastContext';
import { apiRequest } from '../../../lib/api';
import { formatDisplayDate, formatTime12h, getLocalDateStr } from '../../../lib/utils';
import type { Appointment, Pet, ServiceItem, Veterinarian } from '../../../types';

export function OwnerAppointments() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [pets, setPets] = useState<Pet[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [vets, setVets] = useState<Veterinarian[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Booking wizard state
  const [bookOpen, setBookOpen] = useState(false);
  const [petId, setPetId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [vetId, setVetId] = useState('');
  const [apptDate, setApptDate] = useState(() => getLocalDateStr(1));
  const [slots, setSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // View / Reschedule / Cancel modals
  const [viewing, setViewing] = useState<Appointment | null>(null);
  const [rescheduling, setRescheduling] = useState<Appointment | null>(null);
  const [reschedDate, setReschedDate] = useState('');
  const [reschedSlots, setReschedSlots] = useState<string[]>([]);
  const [reschedSlot, setReschedSlot] = useState('');
  const [cancelling, setCancelling] = useState<Appointment | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [apptsRes, petsRes, svcsRes, vetsRes] = await Promise.all([
        apiRequest<{ appointments: Appointment[] }>('/api/owner/appointments'),
        apiRequest<{ pets: Pet[] }>('/api/owner/pets'),
        apiRequest<{ services: ServiceItem[] }>('/api/services'),
        apiRequest<{ veterinarians: Veterinarian[] }>('/api/veterinarians'),
      ]);
      setAppointments(apptsRes.appointments);
      setPets(petsRes.pets);
      setServices(svcsRes.services);
      setVets(vetsRes.veterinarians);

      if (petsRes.pets.length > 0 && !petId) setPetId(petsRes.pets[0].id);
      if (svcsRes.services.length > 0 && !serviceId) setServiceId(svcsRes.services[0].id);
      if (vetsRes.veterinarians.length > 0 && !vetId) setVetId(vetsRes.veterinarians[0].id);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load appointments', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  // Preselect serviceId / vetId from query params
  useEffect(() => {
    const qBook = searchParams.get('book');
    const qSvc = searchParams.get('serviceId');
    const qVet = searchParams.get('vetId');
    if (qSvc) setServiceId(qSvc);
    if (qVet) setVetId(qVet);
    if (qBook === '1') {
      setBookOpen(true);
      searchParams.delete('book');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Fetch available slots when vetId or apptDate changes
  useEffect(() => {
    if (!bookOpen || !vetId || !apptDate) return;
    setSlotsLoading(true);
    setSelectedSlot('');
    apiRequest<{ slots: string[] }>(`/api/slots?vetId=${encodeURIComponent(vetId)}&date=${encodeURIComponent(apptDate)}`)
      .then((res) => setSlots(res.slots))
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [bookOpen, vetId, apptDate]);

  useEffect(() => {
    if (!rescheduling || !reschedDate) return;
    setReschedSlot('');
    apiRequest<{ slots: string[] }>(
      `/api/slots?vetId=${encodeURIComponent(rescheduling.vet_id)}&date=${encodeURIComponent(reschedDate)}&excludeId=${encodeURIComponent(rescheduling.id)}`
    )
      .then((res) => setReschedSlots(res.slots))
      .catch(() => setReschedSlots([]));
  }, [rescheduling, reschedDate]);

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petId || !serviceId || !vetId || !apptDate || !selectedSlot) {
      showToast('Please select a pet, service, veterinarian, date, and open time slot.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/api/owner/appointments', {
        method: 'POST',
        body: JSON.stringify({
          pet_id: petId,
          service_id: serviceId,
          vet_id: vetId,
          appointment_date: apptDate,
          start_time: selectedSlot,
          reason,
        }),
      });
      showToast('Appointment booked successfully!', 'success');
      setBookOpen(false);
      setReason('');
      await loadAll();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to book slot', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduling || !reschedDate || !reschedSlot) return;
    setSubmitting(true);
    try {
      await apiRequest(`/api/owner/appointments/${rescheduling.id}/reschedule`, {
        method: 'PATCH',
        body: JSON.stringify({ appointment_date: reschedDate, start_time: reschedSlot }),
      });
      showToast('Appointment rescheduled', 'success');
      setRescheduling(null);
      await loadAll();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to reschedule', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelConfirm = async () => {
    if (!cancelling) return;
    setSubmitting(true);
    try {
      await apiRequest(`/api/owner/appointments/${cancelling.id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ reason: 'Cancelled by owner via portal' }),
      });
      showToast('Appointment cancelled and slot freed', 'info');
      setCancelling(null);
      await loadAll();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel appointment', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = appointments.filter((a) => (statusFilter === 'all' ? true : a.status === statusFilter));
  const todayStr = getLocalDateStr(0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#263B46]">My Appointments</h2>
          <p className="text-sm text-[#5B6B74]">Book new visits, pick live available slots, reschedule, or cancel prior to the clinic window.</p>
        </div>
        <Button onClick={() => setBookOpen(true)} disabled={pets.length === 0}>
          <CalendarPlus className="w-4 h-4" aria-hidden="true" />
          Book Appointment
        </Button>
      </div>

      {pets.length === 0 && !loading && (
        <div className="rounded-xl border border-[#F6CFA8] bg-[#FFF3E8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#263B46]">Add a pet profile first before booking an appointment.</p>
          <Button size="sm" onClick={() => navigate('/dashboard/owner/pets?add=1')}>Add Pet</Button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer min-h-[38px] ${
              statusFilter === st
                ? 'bg-[#087F78] text-white border-[#087F78]'
                : 'bg-white text-[#263B46] border-[#DCEBE8] hover:bg-[#E8F7F4]'
            }`}
          >
            {st.charAt(0).toUpperCase() + st.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No appointments found"
          description="Schedule a visit with any PetNova veterinarian using live slot availability."
          action={pets.length > 0 ? <Button onClick={() => setBookOpen(true)}>Book Appointment</Button> : undefined}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => (
            <div
              key={a.id}
              className="rounded-2xl border border-[#DCEBE8] bg-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-base font-bold text-[#263B46]">{a.pet_name} · {a.service_name}</h3>
                  <StatusBadge status={a.status} />
                </div>
                <p className="text-sm text-[#5B6B74]">
                  With <strong className="text-[#263B46]">{a.vet_name}</strong> ·{' '}
                  <span className="tabular-nums font-medium">{formatDisplayDate(a.appointment_date)}</span> at{' '}
                  <span className="tabular-nums font-medium">{formatTime12h(a.start_time)}</span>
                </p>
                {a.reason && <p className="text-xs text-[#5B6B74]">Reason: {a.reason}</p>}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button variant="ghost" size="sm" onClick={() => setViewing(a)}>
                  <Eye className="w-4 h-4" />
                  Details
                </Button>
                {(a.status === 'pending' || a.status === 'confirmed') && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setRescheduling(a);
                        setReschedDate(a.appointment_date >= todayStr ? a.appointment_date : todayStr);
                      }}
                    >
                      <CalendarClock className="w-4 h-4" />
                      Reschedule
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-[#C93B2B] hover:bg-[#FEF2F2]"
                      onClick={() => setCancelling(a)}
                    >
                      <XCircle className="w-4 h-4" />
                      Cancel
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Booking Modal */}
      <Modal
        open={bookOpen}
        onClose={() => setBookOpen(false)}
        title="Book an Appointment"
        description="Real-time slot checking ensures no double bookings."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleBookSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="book-pet" className="block text-sm font-semibold text-[#263B46] mb-1">1. Select Pet</label>
              <select id="book-pet" value={petId} onChange={(e) => setPetId(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm bg-white min-h-[44px]">
                {pets.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.species})</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="book-service" className="block text-sm font-semibold text-[#263B46] mb-1">2. Select Service</label>
              <select id="book-service" value={serviceId} onChange={(e) => setServiceId(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm bg-white min-h-[44px]">
                {services.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} (BDT {s.price_min}–{s.price_max})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="book-vet" className="block text-sm font-semibold text-[#263B46] mb-1">3. Veterinarian</label>
              <select id="book-vet" value={vetId} onChange={(e) => setVetId(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm bg-white min-h-[44px]">
                {vets.map((v) => (
                  <option key={v.id} value={v.id}>{v.full_name} — {v.specialization}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="book-date" className="block text-sm font-semibold text-[#263B46] mb-1">4. Preferred Date</label>
              <DatePickerInput
                id="book-date"
                required
                min={todayStr}
                yearRange={[new Date().getFullYear(), new Date().getFullYear() + 2]}
                value={apptDate}
                onChange={setApptDate}
                className="min-h-[44px]"
                ariaLabel="Preferred Date"
              />
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-[#263B46] mb-2">5. Available Time Slots</p>
            {slotsLoading ? (
              <Skeleton className="h-16 w-full" />
            ) : slots.length === 0 ? (
              <p className="text-xs text-[#9E341F] bg-[#FFF3E8] border border-[#F6CFA8] rounded-lg px-3.5 py-2.5">
                No open slots on this date for the selected veterinarian (clinic day off or fully booked). Please try another date or vet.
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {slots.map((sl) => (
                  <button
                    key={sl}
                    type="button"
                    onClick={() => setSelectedSlot(sl)}
                    className={`px-3 py-2 rounded-lg border text-xs font-semibold tabular-nums min-h-[40px] cursor-pointer transition-colors ${
                      selectedSlot === sl
                        ? 'bg-[#087F78] text-white border-[#087F78]'
                        : 'bg-white text-[#263B46] border-[#DCEBE8] hover:bg-[#E8F7F4]'
                    }`}
                  >
                    {formatTime12h(sl)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="book-reason" className="block text-sm font-semibold text-[#263B46] mb-1">6. Visit Reason / Symptoms</label>
            <textarea id="book-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" placeholder="Briefly describe the reason for the visit" />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setBookOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={submitting || !selectedSlot}>
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Details Modal */}
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title="Appointment Details">
        {viewing && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-bold text-base text-[#263B46]">{viewing.pet_name} · {viewing.service_name}</span>
              <StatusBadge status={viewing.status} />
            </div>
            <p className="text-[#5B6B74]">Veterinarian: <strong className="text-[#263B46]">{viewing.vet_name}</strong></p>
            <p className="text-[#5B6B74] tabular-nums">
              Date &amp; Time: <strong className="text-[#263B46]">{formatDisplayDate(viewing.appointment_date)} at {formatTime12h(viewing.start_time)}</strong>
            </p>
            <div className="rounded-xl bg-[#F7FBFA] border border-[#DCEBE8] p-3.5">
              <p className="text-xs font-semibold text-[#087F78]">Visit Reason</p>
              <p className="text-[#263B46] mt-1">{viewing.reason || 'Routine visit'}</p>
            </div>
            {viewing.cancelled_reason && (
              <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-3.5">
                <p className="text-xs font-semibold text-[#991B1B]">Cancellation Note</p>
                <p className="text-[#263B46] mt-1">{viewing.cancelled_reason}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Reschedule Modal */}
      <Modal open={Boolean(rescheduling)} onClose={() => setRescheduling(null)} title="Reschedule Appointment">
        {rescheduling && (
          <form onSubmit={handleReschedule} className="space-y-4">
            <p className="text-sm text-[#5B6B74]">
              Pick a new date and open slot for <strong className="text-[#263B46]">{rescheduling.pet_name}</strong> with {rescheduling.vet_name}.
            </p>
            <div>
              <label htmlFor="resched-date" className="block text-sm font-semibold text-[#263B46] mb-1">New Date</label>
              <DatePickerInput
                id="resched-date"
                required
                min={todayStr}
                yearRange={[new Date().getFullYear(), new Date().getFullYear() + 2]}
                value={reschedDate}
                onChange={setReschedDate}
                className="min-h-[44px]"
                ariaLabel="New Date"
              />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#263B46] mb-2">Available Slots</p>
              {reschedSlots.length === 0 ? (
                <p className="text-xs text-[#9E341F]">No open slots on this date. Choose another day.</p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {reschedSlots.map((sl) => (
                    <button
                      key={sl}
                      type="button"
                      onClick={() => setReschedSlot(sl)}
                      className={`px-3 py-2 rounded-lg border text-xs font-semibold tabular-nums cursor-pointer ${
                        reschedSlot === sl
                          ? 'bg-[#087F78] text-white border-[#087F78]'
                          : 'bg-white text-[#263B46] border-[#DCEBE8] hover:bg-[#E8F7F4]'
                      }`}
                    >
                      <Clock className="w-3 h-3 inline mr-1" />
                      {formatTime12h(sl)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="pt-2 flex justify-end gap-3">
              <Button type="button" variant="ghost" onClick={() => setRescheduling(null)}>Cancel</Button>
              <Button type="submit" disabled={submitting || !reschedSlot}>Confirm New Time</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(cancelling)}
        onClose={() => setCancelling(null)}
        onConfirm={handleCancelConfirm}
        title="Cancel Appointment"
        message={`Cancel ${cancelling?.pet_name}’s appointment on ${cancelling ? formatDisplayDate(cancelling.appointment_date) : ''}? Cancelling frees the slot immediately.`}
        confirmLabel="Cancel Appointment"
        destructive
        loading={submitting}
      />
    </div>
  );
}
