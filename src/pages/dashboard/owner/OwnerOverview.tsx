import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PawPrint, CalendarCheck, FileHeart, Plus, Bell, Check } from 'lucide-react';
import { Button, EmptyState, Skeleton, StatusBadge } from '../../../components/ui/CommonUI';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { apiRequest } from '../../../lib/api';
import { calculatePetAge, formatDisplayDate, formatTime12h } from '../../../lib/utils';
import type { Appointment, MedicalRecord, NotificationItem, Pet } from '../../../types';

interface OwnerOverviewData {
  pets: Pet[];
  upcomingAppointments: Appointment[];
  recentRecords: MedicalRecord[];
  notifications: NotificationItem[];
}

export function OwnerOverview() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState<OwnerOverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<OwnerOverviewData>('/api/owner/overview');
      setData(res);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load dashboard', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const markRead = async (id: string) => {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
      setData((prev) =>
        prev ? { ...prev, notifications: prev.notifications.map((n) => (n.id === id ? { ...n, is_read: 1 } : n)) } : prev
      );
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Actions */}
      <section className="rounded-2xl border border-[#DCEBE8] bg-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#263B46]">Welcome, {user?.full_name}</h2>
          <p className="text-sm text-[#5B6B74] mt-1">
            Track your companions’ upcoming visits, digital diagnoses, and preventive vaccine schedules.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Button variant="outline" onClick={() => navigate('/dashboard/owner/pets?add=1')}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Pet
          </Button>
          <Button variant="primary" onClick={() => navigate('/dashboard/owner/appointments?book=1')}>
            <CalendarCheck className="w-4 h-4" aria-hidden="true" />
            Book Appointment
          </Button>
        </div>
      </section>

      {/* Summary KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#DCEBE8] bg-white p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#E8F7F4] text-[#087F78] flex items-center justify-center shrink-0">
            <PawPrint className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#5B6B74]">Registered Pets</p>
            <p className="text-2xl font-bold text-[#263B46] tabular-nums">{data?.pets.length ?? 0}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#DCEBE8] bg-white p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#FFF3E8] text-[#9E341F] flex items-center justify-center shrink-0">
            <CalendarCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#5B6B74]">Upcoming Visits</p>
            <p className="text-2xl font-bold text-[#263B46] tabular-nums">{data?.upcomingAppointments.length ?? 0}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#DCEBE8] bg-white p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#E8F7F4] text-[#087F78] flex items-center justify-center shrink-0">
            <FileHeart className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#5B6B74]">Medical Consultations</p>
            <p className="text-2xl font-bold text-[#263B46] tabular-nums">{data?.recentRecords.length ?? 0}</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upcoming Appointments */}
        <section className="lg:col-span-7 rounded-2xl border border-[#DCEBE8] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-[#263B46]">Upcoming Appointments</h3>
            <button
              type="button"
              onClick={() => navigate('/dashboard/owner/appointments')}
              className="text-xs font-semibold text-[#087F78] hover:underline cursor-pointer"
            >
              Manage all →
            </button>
          </div>

          {!data || data.upcomingAppointments.length === 0 ? (
            <EmptyState
              title="No upcoming visits scheduled"
              description="Book a checkup, vaccination, or dental visit with a PetNova veterinarian."
              action={
                <Button size="sm" onClick={() => navigate('/dashboard/owner/appointments?book=1')}>
                  Book Appointment
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-[#DCEBE8]">
              {data.upcomingAppointments.map((a) => (
                <div key={a.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#263B46]">
                      {a.pet_name} · {a.service_name}
                    </p>
                    <p className="text-xs text-[#5B6B74] mt-0.5 tabular-nums">
                      {formatDisplayDate(a.appointment_date)} at {formatTime12h(a.start_time)} · {a.vet_name}
                    </p>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Notifications */}
        <section className="lg:col-span-5 rounded-2xl border border-[#DCEBE8] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#087F78]" aria-hidden="true" />
            <h3 className="text-lg font-bold text-[#263B46]">Recent Notifications</h3>
          </div>
          {!data || data.notifications.length === 0 ? (
            <p className="text-sm text-[#5B6B74]">You are all caught up.</p>
          ) : (
            <div className="space-y-2.5">
              {data.notifications.slice(0, 5).map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-3.5 ${
                    n.is_read === 0 ? 'border-[#CBEBE4] bg-[#E8F7F4]/50' : 'border-[#DCEBE8] bg-[#F7FBFA]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#263B46]">{n.title}</p>
                    {n.is_read === 0 && (
                      <button
                        type="button"
                        onClick={() => void markRead(n.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#087F78] hover:underline shrink-0 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        Mark read
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-[#5B6B74] mt-1">{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* My Pets + Recent Medical Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 rounded-2xl border border-[#DCEBE8] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-[#263B46]">My Companions</h3>
            <button
              type="button"
              onClick={() => navigate('/dashboard/owner/pets')}
              className="text-xs font-semibold text-[#087F78] hover:underline cursor-pointer"
            >
              View pets →
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data?.pets.slice(0, 4).map((p) => (
              <div key={p.id} className="rounded-xl border border-[#DCEBE8] bg-[#F7FBFA] p-3.5">
                <p className="text-sm font-bold text-[#263B46]">{p.name}</p>
                <p className="text-xs text-[#5B6B74]">
                  {p.species} · {p.breed || 'Mixed'}
                </p>
                <p className="text-xs text-[#087F78] font-medium mt-1 tabular-nums">
                  {calculatePetAge(p.date_of_birth)} · {p.weight_kg} kg
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 rounded-2xl border border-[#DCEBE8] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-[#263B46]">Recent Medical Activity</h3>
            <button
              type="button"
              onClick={() => navigate('/dashboard/owner/records')}
              className="text-xs font-semibold text-[#087F78] hover:underline cursor-pointer"
            >
              All records →
            </button>
          </div>
          {!data || data.recentRecords.length === 0 ? (
            <p className="text-sm text-[#5B6B74]">No medical consultations logged yet.</p>
          ) : (
            <div className="divide-y divide-[#DCEBE8]">
              {data.recentRecords.map((r) => (
                <div key={r.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#263B46]">{r.pet_name} — {r.diagnosis}</p>
                    <span className="text-xs text-[#5B6B74] tabular-nums shrink-0">{formatDisplayDate(r.visit_date)}</span>
                  </div>
                  <p className="text-xs text-[#5B6B74] mt-0.5">{r.treatment} · {r.vet_name}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
