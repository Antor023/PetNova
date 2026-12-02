import React, { useEffect, useState } from 'react';
import { FileHeart, Syringe, Plus, Pencil } from 'lucide-react';
import { Button, EmptyState, Modal, Skeleton } from '../../../components/ui/CommonUI';
import { DatePickerInput } from '../../../components/ui/DatePickerInput';
import { useToast } from '../../../context/ToastContext';
import { apiRequest } from '../../../lib/api';
import { calculatePetAge, formatDisplayDate, getLocalDateStr } from '../../../lib/utils';
import type { MedicalRecord, Pet, Vaccination } from '../../../types';

export function VetPatients() {
  const { showToast } = useToast();
  const [patients, setPatients] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null);
  const [chart, setChart] = useState<{ pet: Pet; records: MedicalRecord[]; vaccinations: Vaccination[] } | null>(null);
  const [chartLoading, setChartLoading] = useState(false);

  // Add / Edit Note Modal
  const [noteOpen, setNoteOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MedicalRecord | null>(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [treatment, setTreatment] = useState('');
  const [notes, setNotes] = useState('');

  // Add Vaccination Modal
  const [vacOpen, setVacOpen] = useState(false);
  const [vaccineName, setVaccineName] = useState('');
  const [dateGiven, setDateGiven] = useState(() => getLocalDateStr(0));
  const [nextDueDate, setNextDueDate] = useState(() => getLocalDateStr(365));
  const [batchNumber, setBatchNumber] = useState('');

  useEffect(() => {
    apiRequest<{ patients: Pet[] }>('/api/vet/patients')
      .then((res) => setPatients(res.patients))
      .catch((err: unknown) => showToast(err instanceof Error ? err.message : 'Failed to load patients', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const openChart = async (petId: string) => {
    setSelectedPetId(petId);
    setChartLoading(true);
    try {
      const res = await apiRequest<{ pet: Pet; records: MedicalRecord[]; vaccinations: Vaccination[] }>(`/api/vet/patients/${petId}/records`);
      setChart(res);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Access denied or failed to load chart', 'error');
    } finally {
      setChartLoading(false);
    }
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPetId) return;
    try {
      if (editingRecord) {
        await apiRequest(`/api/vet/medical-records/${editingRecord.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ diagnosis, treatment, notes }),
        });
        showToast('Consultation note updated', 'success');
      } else {
        await apiRequest('/api/vet/medical-records', {
          method: 'POST',
          body: JSON.stringify({ pet_id: selectedPetId, diagnosis, treatment, notes }),
        });
        showToast('Consultation note added', 'success');
      }
      setNoteOpen(false);
      await openChart(selectedPetId);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to save note', 'error');
    }
  };

  const handleSaveVaccination = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPetId) return;
    try {
      await apiRequest('/api/vet/vaccinations', {
        method: 'POST',
        body: JSON.stringify({
          pet_id: selectedPetId,
          vaccine_name: vaccineName,
          date_given: dateGiven,
          next_due_date: nextDueDate,
          batch_number: batchNumber,
        }),
      });
      showToast('Vaccination logged', 'success');
      setVacOpen(false);
      setVaccineName('');
      setBatchNumber('');
      await openChart(selectedPetId);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to save vaccination', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#263B46]">Assigned Patients</h2>
        <p className="text-sm text-[#5B6B74]">Access restricted strictly to pets with an appointment assigned to you.</p>
      </div>

      {loading ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : patients.length === 0 ? (
        <EmptyState title="No assigned patients yet" description="Pets booked with you will appear in your patient roster automatically." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-2.5">
            {patients.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => void openChart(p.id)}
                className={`w-full text-left rounded-2xl border p-4 transition-colors cursor-pointer ${
                  selectedPetId === p.id
                    ? 'border-[#087F78] bg-[#E8F7F4]/70'
                    : 'border-[#DCEBE8] bg-white hover:bg-[#F7FBFA]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-bold text-[#263B46]">{p.name}</p>
                  <span className="text-xs font-semibold text-[#087F78] tabular-nums">{p.weight_kg} kg</span>
                </div>
                <p className="text-xs text-[#5B6B74] mt-0.5">
                  {p.species} · {p.breed || 'Mixed'} · {calculatePetAge(p.date_of_birth)}
                </p>
                <p className="text-xs text-[#5B6B74] mt-1">Owner: {p.owner_name} · {p.owner_phone}</p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-7">
            {!selectedPetId ? (
              <EmptyState title="Select a patient" description="Choose any assigned companion on the left to inspect medical history and add clinical notes or vaccinations." />
            ) : chartLoading ? (
              <Skeleton className="h-72 rounded-2xl" />
            ) : chart ? (
              <div className="rounded-2xl border border-[#DCEBE8] bg-white p-6 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#DCEBE8]">
                  <div>
                    <h3 className="text-xl font-bold text-[#263B46]">{chart.pet.name}</h3>
                    <p className="text-xs text-[#5B6B74]">
                      {chart.pet.species} · {chart.pet.breed} · {chart.pet.gender} · {calculatePetAge(chart.pet.date_of_birth)}
                    </p>
                    {chart.pet.medical_notes && (
                      <p className="text-xs text-[#087F78] mt-1.5">Notes: {chart.pet.medical_notes}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        setEditingRecord(null);
                        setDiagnosis('');
                        setTreatment('');
                        setNotes('');
                        setNoteOpen(true);
                      }}
                    >
                      <Plus className="w-4 h-4" />
                      Add Consultation
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setVacOpen(true)}>
                      <Syringe className="w-4 h-4" />
                      Log Vaccine
                    </Button>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-[#263B46] flex items-center gap-1.5">
                    <FileHeart className="w-4 h-4 text-[#087F78]" />
                    Medical History ({chart.records.length})
                  </h4>
                  {chart.records.length === 0 ? (
                    <p className="text-xs text-[#5B6B74]">No medical records logged yet.</p>
                  ) : (
                    chart.records.map((r) => (
                      <div key={r.id} className="rounded-xl border border-[#DCEBE8] bg-[#F7FBFA] p-4 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-bold text-[#263B46]">{r.diagnosis}</p>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs text-[#5B6B74] tabular-nums">{formatDisplayDate(r.visit_date)}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRecord(r);
                                setDiagnosis(r.diagnosis);
                                setTreatment(r.treatment);
                                setNotes(r.notes);
                                setNoteOpen(true);
                              }}
                              aria-label="Edit consultation note"
                              className="p-1 text-[#087F78] hover:bg-white rounded cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-[#263B46]"><strong>Treatment:</strong> {r.treatment}</p>
                        {r.notes && <p className="text-xs text-[#5B6B74]">{r.notes}</p>}
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-[#263B46] flex items-center gap-1.5">
                    <Syringe className="w-4 h-4 text-[#087F78]" />
                    Vaccinations ({chart.vaccinations.length})
                  </h4>
                  {chart.vaccinations.length === 0 ? (
                    <p className="text-xs text-[#5B6B74]">No vaccination records yet.</p>
                  ) : (
                    <div className="divide-y divide-[#DCEBE8] border border-[#DCEBE8] rounded-xl">
                      {chart.vaccinations.map((v) => (
                        <div key={v.id} className="p-3 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-semibold text-[#263B46]">{v.vaccine_name}</p>
                            <p className="text-[#5B6B74]">Given {formatDisplayDate(v.date_given)} · Batch {v.batch_number || 'N/A'}</p>
                          </div>
                          <span className="font-semibold text-[#087F78] tabular-nums">Due {formatDisplayDate(v.next_due_date)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      <Modal open={noteOpen} onClose={() => setNoteOpen(false)} title={editingRecord ? 'Edit Consultation Note' : 'New Consultation Note'}>
        <form onSubmit={handleSaveRecord} className="space-y-4">
          <div>
            <label htmlFor="vr-diag" className="block text-sm font-semibold text-[#263B46] mb-1">Diagnosis</label>
            <input id="vr-diag" type="text" required value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm min-h-[42px]" />
          </div>
          <div>
            <label htmlFor="vr-treat" className="block text-sm font-semibold text-[#263B46] mb-1">Treatment</label>
            <input id="vr-treat" type="text" required value={treatment} onChange={(e) => setTreatment(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm min-h-[42px]" />
          </div>
          <div>
            <label htmlFor="vr-notes" className="block text-sm font-semibold text-[#263B46] mb-1">Notes</label>
            <textarea id="vr-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setNoteOpen(false)}>Cancel</Button>
            <Button type="submit">Save Note</Button>
          </div>
        </form>
      </Modal>

      <Modal open={vacOpen} onClose={() => setVacOpen(false)} title="Record Vaccination">
        <form onSubmit={handleSaveVaccination} className="space-y-4">
          <div>
            <label htmlFor="vac-name" className="block text-sm font-semibold text-[#263B46] mb-1">Vaccine Name</label>
            <input id="vac-name" type="text" required value={vaccineName} onChange={(e) => setVaccineName(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm min-h-[42px]" placeholder="e.g. Rabies 3-Year" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="vac-given" className="block text-sm font-semibold text-[#263B46] mb-1">Date Given</label>
              <DatePickerInput
                id="vac-given"
                required
                max={getLocalDateStr(0)}
                value={dateGiven}
                onChange={setDateGiven}
                ariaLabel="Date Given"
              />
            </div>
            <div>
              <label htmlFor="vac-due" className="block text-sm font-semibold text-[#263B46] mb-1">Next Due Date</label>
              <DatePickerInput
                id="vac-due"
                required
                min={dateGiven || getLocalDateStr(0)}
                yearRange={[new Date().getFullYear(), new Date().getFullYear() + 5]}
                value={nextDueDate}
                onChange={setNextDueDate}
                ariaLabel="Next Due Date"
              />
            </div>
          </div>
          <div>
            <label htmlFor="vac-batch" className="block text-sm font-semibold text-[#263B46] mb-1">Batch / Lot Number</label>
            <input id="vac-batch" type="text" value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm min-h-[42px]" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setVacOpen(false)}>Cancel</Button>
            <Button type="submit">Log Vaccination</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
