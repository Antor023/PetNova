import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Users, CheckCircle2, Clock } from 'lucide-react';
import { Button, Skeleton, StatusBadge } from '../../../components/ui/CommonUI';
import { useToast } from '../../../context/ToastContext';
import { apiRequest } from '../../../lib/api';
import { formatDisplayDate, formatTime12h } from '../../../lib/utils';
import type { Appointment, MedicalRecord, Veterinarian } from '../../../types';

interface VetOverviewData {
  vetProfile: Veterinarian;
  stats: {
    todayCount: number;
    upcomingCount: number;
    assignedPatientsCount: number;
    completedTotal: number;
  };
  appointments: Appointment[];
  recentConsultations: MedicalRecord[];
}

export function VetOverview() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState<VetOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [calMode, setCalMode] = useState<'day' | 'week' | 'month'>('week');

  useEffect(() => {
    apiRequest<VetOverviewData>('/api/vet/overview')
      .then(setData)
      .catch((err: unknown) => showToast(err instanceof Error ? err.message : 'Failed to load vet overview', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const todayStr = new Date().toISOString().slice(0, 10);

  const calendarAppointments = useMemo(() => {
    if (!data) return [];
    const now = new Date();
    return data.appointments.filter((a) => {
      if (calMode === 'day') return a.appointment_date === todayStr;
      if (calMode === 'week') {
        const end = new Date(now);
        end.setDate(end.getDate() + 7);
        const endStr = end.toISOString().slice(0, 10);
        return a.appointment_date >= todayStr && a.appointment_date <= endStr;
      }
      const monthPrefix = todayStr.slice(0, 7);
      return a.appointment_date.startsWith(monthPrefix);
    });
  }, [data, calMode, todayStr]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#DCEBE8] bg-white p-5 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#E8F7F4] text-[#087F78] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-[#5B6B74]">Today’s Schedule</p>
            <p className="text-2xl font-bold text-[#263B46] tabular-nums">{data?.stats.todayCount ?? 0}</p>
          </div>
        </div>
        <div className="rounded-2xl border border-[#DCEBE8] bg-white p-5 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#FFF3E8] text-[#9E341F] flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-[#5B6B74]">Upcoming Visits</p>
            <p className="text-2xl font-bold text-[#263B46] tabular-nums">{data?.stats.upcomingCount ?? 0}</p>
          </div>
        </div>
        <div className="rounded-2xl border border-[#DCEBE8] bg-white p-5 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#E8F7F4] text-[#087F78] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-[#5B6B74]">Assigned Patients</p>
            <p className="text-2xl font-bold text-[#263B46] tabular-nums">{data?.stats.assignedPatientsCount ?? 0}</p>
          </div>
        </div>
        <div className="rounded-2xl border border-[#DCEBE8] bg-white p-5 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#ECFDF3] text-[#14532D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-[#5B6B74]">Recent Consultations</p>
            <p className="text-2xl font-bold text-[#263B46] tabular-nums">{data?.recentConsultations.length ?? 0}</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Calendar View */}
        <section className="lg:col-span-8 rounded-2xl border border-[#DCEBE8] bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#263B46]">Clinical Schedule Calendar</h2>
              <p className="text-xs text-[#5B6B74]">Switch between today, 7-day week, or current month view.</p>
            </div>
            <div className="inline-flex p-1 rounded-lg bg-[#F7FBFA] border border-[#DCEBE8] gap-1">
              {(['day', 'week', 'month'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setCalMode(m)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    calMode === m ? 'bg-[#087F78] text-white' : 'text-[#263B46] hover:bg-white'
                  }`}
                >
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {calendarAppointments.length === 0 ? (
            <p className="text-sm text-[#5B6B74] py-8 text-center">No appointments scheduled for this {calMode} window.</p>
          ) : (
            <div className="divide-y divide-[#DCEBE8]">
              {calendarAppointments.map((a) => (
                <div key={a.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#263B46]">
                      {a.pet_name} ({a.pet_species}) · {a.service_name}
                    </p>
                    <p className="text-xs text-[#5B6B74] mt-0.5 tabular-nums">
                      {formatDisplayDate(a.appointment_date)} at {formatTime12h(a.start_time)} · Owner: {a.owner_name}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <StatusBadge status={a.status} />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <Button variant="outline" size="sm" onClick={() => navigate('/dashboard/vet/appointments')}>
              Manage All Appointments →
            </Button>
          </div>
        </section>

        {/* Recent Consultations */}
        <section className="lg:col-span-4 rounded-2xl border border-[#DCEBE8] bg-white p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#263B46]">Recent Consultations</h2>
          {!data || data.recentConsultations.length === 0 ? (
            <p className="text-sm text-[#5B6B74]">No consultation notes logged yet.</p>
          ) : (
            <div className="space-y-3">
              {data.recentConsultations.map((r) => (
                <div key={r.id} className="rounded-xl border border-[#DCEBE8] bg-[#F7FBFA] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#087F78]">{r.pet_name}</p>
                    <span className="text-[11px] text-[#5B6B74] tabular-nums">{formatDisplayDate(r.visit_date)}</span>
                  </div>
                  <p className="text-sm font-semibold text-[#263B46] mt-1">{r.diagnosis}</p>
                  <p className="text-xs text-[#5B6B74] mt-0.5 line-clamp-2">{r.treatment}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
