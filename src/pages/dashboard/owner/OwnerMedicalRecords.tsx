import React, { useEffect, useState } from 'react';
import { FileHeart, Syringe, Pill } from 'lucide-react';
import { EmptyState, Skeleton } from '../../../components/ui/CommonUI';
import { useToast } from '../../../context/ToastContext';
import { apiRequest } from '../../../lib/api';
import { formatDisplayDate } from '../../../lib/utils';
import type { MedicalRecord, Vaccination } from '../../../types';

export function OwnerMedicalRecords() {
  const { showToast } = useToast();
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [vaccinations, setVaccinations] = useState<Vaccination[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'consultations' | 'vaccinations'>('consultations');

  useEffect(() => {
    apiRequest<{ records: MedicalRecord[]; vaccinations: Vaccination[] }>('/api/owner/medical-records')
      .then((res) => {
        setRecords(res.records);
        setVaccinations(res.vaccinations);
      })
      .catch((err: unknown) => showToast(err instanceof Error ? err.message : 'Failed to load medical records', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#263B46]">Medical &amp; Vaccination Records</h2>
        <p className="text-sm text-[#5B6B74]">Read-only clinical summaries, prescribed medications, and immunization due dates authored by your veterinarian.</p>
      </div>

      <div className="inline-flex p-1 rounded-xl bg-white border border-[#DCEBE8] gap-1">
        <button
          type="button"
          onClick={() => setTab('consultations')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold min-h-[38px] cursor-pointer ${
            tab === 'consultations' ? 'bg-[#087F78] text-white' : 'text-[#263B46] hover:bg-[#F7FBFA]'
          }`}
        >
          Consultations ({records.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('vaccinations')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold min-h-[38px] cursor-pointer ${
            tab === 'vaccinations' ? 'bg-[#087F78] text-white' : 'text-[#263B46] hover:bg-[#F7FBFA]'
          }`}
        >
          Vaccinations ({vaccinations.length})
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      ) : tab === 'consultations' ? (
        records.length === 0 ? (
          <EmptyState
            icon={<FileHeart className="w-6 h-6" />}
            title="No consultation notes yet"
            description="Completed veterinary visits and prescribed treatments will appear here automatically."
          />
        ) : (
          <div className="space-y-4">
            {records.map((r) => (
              <article key={r.id} className="rounded-2xl border border-[#DCEBE8] bg-white p-6 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#087F78]">{r.pet_name} ({r.pet_species}) · {r.vet_name}</p>
                    <h3 className="text-lg font-bold text-[#263B46] mt-0.5">{r.diagnosis}</h3>
                  </div>
                  <span className="text-xs font-semibold text-[#5B6B74] tabular-nums">{formatDisplayDate(r.visit_date)}</span>
                </div>
                <p className="text-sm text-[#263B46]"><strong>Treatment:</strong> {r.treatment}</p>
                {r.notes && <p className="text-sm text-[#5B6B74]"><strong>Vet Notes:</strong> {r.notes}</p>}

                {r.prescriptions && r.prescriptions.length > 0 && (
                  <div className="pt-3 border-t border-[#DCEBE8]">
                    <p className="text-xs font-semibold text-[#087F78] flex items-center gap-1.5 mb-2">
                      <Pill className="w-4 h-4" />
                      Prescriptions
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {r.prescriptions.map((rx) => (
                        <div key={rx.id} className="rounded-xl bg-[#F7FBFA] border border-[#DCEBE8] p-3 text-xs">
                          <p className="font-bold text-[#263B46]">{rx.medication} — {rx.dosage}</p>
                          <p className="text-[#5B6B74] mt-0.5">{rx.frequency} · {rx.duration}</p>
                          {rx.instructions && <p className="text-[#263B46] mt-1">{rx.instructions}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )
      ) : vaccinations.length === 0 ? (
        <EmptyState
          icon={<Syringe className="w-6 h-6" />}
          title="No vaccinations recorded yet"
          description="Your pets’ vaccination history and upcoming booster due dates will display here."
        />
      ) : (
        <div className="rounded-2xl border border-[#DCEBE8] bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F7FBFA] border-b border-[#DCEBE8] text-xs font-semibold text-[#5B6B74]">
              <tr>
                <th className="px-5 py-3.5">Pet</th>
                <th className="px-5 py-3.5">Vaccine</th>
                <th className="px-5 py-3.5">Date Given</th>
                <th className="px-5 py-3.5">Next Due</th>
                <th className="px-5 py-3.5">Batch &amp; Clinician</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCEBE8]">
              {vaccinations.map((v) => (
                <tr key={v.id} className="hover:bg-[#F7FBFA]">
                  <td className="px-5 py-3.5 font-semibold text-[#263B46]">{v.pet_name}</td>
                  <td className="px-5 py-3.5 text-[#263B46]">{v.vaccine_name}</td>
                  <td className="px-5 py-3.5 tabular-nums text-[#5B6B74]">{formatDisplayDate(v.date_given)}</td>
                  <td className="px-5 py-3.5 tabular-nums font-semibold text-[#087F78]">{formatDisplayDate(v.next_due_date)}</td>
                  <td className="px-5 py-3.5 text-xs text-[#5B6B74]">{v.batch_number || '—'} · {v.vet_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
