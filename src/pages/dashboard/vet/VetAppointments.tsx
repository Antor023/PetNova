import React, { useEffect, useState } from 'react';
import { FilePlus2, Plus, Trash2 } from 'lucide-react';
import { Button, EmptyState, Modal, Skeleton, StatusBadge } from '../../../components/ui/CommonUI';
import { useToast } from '../../../context/ToastContext';
import { apiRequest } from '../../../lib/api';
import { formatDisplayDate, formatTime12h } from '../../../lib/utils';
import type { Appointment, AppointmentStatus } from '../../../types';

interface RxDraft {
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

export function VetAppointments() {
  const { showToast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  // Consultation authoring modal
  const [consultAppt, setConsultAppt] = useState<Appointment | null>(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [treatment, setTreatment] = useState('');
  const [notes, setNotes] = useState('');
  const [rxList, setRxList] = useState<RxDraft[]>([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ appointments: Appointment[] }>('/api/vet/appointments');
      setAppointments(res.appointments);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load appointments', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const updateStatus = async (id: string, status: AppointmentStatus) => {
    try {
      await apiRequest(`/api/vet/appointments/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      showToast(`Appointment marked ${status}`, 'success');
      await load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Status update failed', 'error');
    }
  };

  const openConsult = (appt: Appointment) => {
    setConsultAppt(appt);
    setDiagnosis('');
    setTreatment('');
    setNotes('');
    setRxList([{ medication: '', dosage: '', frequency: 'Once daily', duration: '7 days', instructions: '' }]);
  };

  const handleSaveConsult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultAppt) return;
    setSaving(true);
    try {
      await apiRequest('/api/vet/medical-records', {
        method: 'POST',
        body: JSON.stringify({
          pet_id: consultAppt.pet_id,
          appointment_id: consultAppt.id,
          visit_date: consultAppt.appointment_date,
          diagnosis,
          treatment,
          notes,
          prescriptions: rxList.filter((r) => r.medication.trim() && r.dosage.trim()),
        }),
      });
      showToast('Consultation note saved and appointment completed', 'success');
      setConsultAppt(null);
      await load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to save consultation', 'error');
    } finally {
      setSaving(false);
    }
  };

  const filtered = appointments.filter((a) => (filter === 'all' ? true : a.status === filter));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#263B46]">Assigned Appointments</h2>
        <p className="text-sm text-[#5B6B74]">Confirm pending visits, record clinical consultations, or cancel when needed.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer min-h-[38px] ${
              filter === st ? 'bg-[#087F78] text-white border-[#087F78]' : 'bg-white text-[#263B46] border-[#DCEBE8] hover:bg-[#E8F7F4]'
            }`}
          >
            {st.charAt(0).toUpperCase() + st.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : filtered.length === 0 ? (
        <EmptyState title="No appointments in this filter" description="Switch status filters or check your weekly availability." />
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => (
            <div key={a.id} className="rounded-2xl border border-[#DCEBE8] bg-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-base font-bold text-[#263B46]">{a.pet_name} ({a.pet_species}) · {a.service_name}</h3>
                  <StatusBadge status={a.status} />
                </div>
                <p className="text-xs sm:text-sm text-[#5B6B74] tabular-nums">
                  {formatDisplayDate(a.appointment_date)} at {formatTime12h(a.start_time)} · Owner: {a.owner_name} ({a.owner_phone})
                </p>
                {a.reason && <p className="text-xs text-[#5B6B74]">Reason: {a.reason}</p>}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {a.status === 'pending' && (
                  <Button size="sm" variant="secondary" onClick={() => void updateStatus(a.id, 'confirmed')}>
                    Confirm
                  </Button>
                )}
                {(a.status === 'pending' || a.status === 'confirmed') && (
                  <>
                    <Button size="sm" variant="primary" onClick={() => openConsult(a)}>
                      <FilePlus2 className="w-4 h-4" />
                      Record Consultation
                    </Button>
                    <Button size="sm" variant="ghost" className="text-[#C93B2B] hover:bg-[#FEF2F2]" onClick={() => void updateStatus(a.id, 'cancelled')}>
                      Cancel
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(consultAppt)}
        onClose={() => setConsultAppt(null)}
        title={`Consultation Note — ${consultAppt?.pet_name ?? ''}`}
        description={consultAppt ? `${consultAppt.service_name} · ${formatDisplayDate(consultAppt.appointment_date)}` : undefined}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveConsult} className="space-y-4">
          <div>
            <label htmlFor="c-diag" className="block text-sm font-semibold text-[#263B46] mb-1">Diagnosis</label>
            <input id="c-diag" type="text" required value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2 text-sm min-h-[42px]" placeholder="Primary clinical finding" />
          </div>
          <div>
            <label htmlFor="c-treat" className="block text-sm font-semibold text-[#263B46] mb-1">Treatment Provided</label>
            <input id="c-treat" type="text" required value={treatment} onChange={(e) => setTreatment(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2 text-sm min-h-[42px]" placeholder="Procedures, fluids, or therapeutic action" />
          </div>
          <div>
            <label htmlFor="c-notes" className="block text-sm font-semibold text-[#263B46] mb-1">Clinical &amp; Home-Care Notes</label>
            <textarea id="c-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2 text-sm" placeholder="Follow-up observations and owner care instructions" />
          </div>

          <div className="pt-2 border-t border-[#DCEBE8] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#263B46]">Prescriptions (Optional)</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRxList((prev) => [...prev, { medication: '', dosage: '', frequency: 'Once daily', duration: '7 days', instructions: '' }])}
              >
                <Plus className="w-3.5 h-3.5" />
                Add Medication
              </Button>
            </div>
            {rxList.map((rx, idx) => (
              <div key={idx} className="rounded-xl border border-[#DCEBE8] bg-[#F7FBFA] p-3 space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Medication name"
                    value={rx.medication}
                    onChange={(e) => setRxList((prev) => prev.map((item, i) => (i === idx ? { ...item, medication: e.target.value } : item)))}
                    className="rounded-lg border border-[#DCEBE8] bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Dosage (e.g. 10 mg)"
                    value={rx.dosage}
                    onChange={(e) => setRxList((prev) => prev.map((item, i) => (i === idx ? { ...item, dosage: e.target.value } : item)))}
                    className="rounded-lg border border-[#DCEBE8] bg-white px-3 py-2 text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Frequency"
                    value={rx.frequency}
                    onChange={(e) => setRxList((prev) => prev.map((item, i) => (i === idx ? { ...item, frequency: e.target.value } : item)))}
                    className="rounded-lg border border-[#DCEBE8] bg-white px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Duration"
                    value={rx.duration}
                    onChange={(e) => setRxList((prev) => prev.map((item, i) => (i === idx ? { ...item, duration: e.target.value } : item)))}
                    className="rounded-lg border border-[#DCEBE8] bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setRxList((prev) => prev.filter((_, i) => i !== idx))}
                    className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-[#C93B2B] hover:bg-[#FEF2F2] rounded-lg px-2 py-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setConsultAppt(null)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Consultation & Complete'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
