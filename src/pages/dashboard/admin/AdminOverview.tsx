import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Users, PawPrint, Stethoscope, CalendarCheck, Clock, CheckCircle2, Activity } from 'lucide-react';
import { Skeleton } from '../../../components/ui/CommonUI';
import { useToast } from '../../../context/ToastContext';
import { apiRequest } from '../../../lib/api';
import type { ActivityLogItem } from '../../../types';

interface AdminOverviewResponse {
  stats: {
    totalUsers: number;
    totalPets: number;
    totalVets: number;
    totalAppointments: number;
    pendingAppointments: number;
    completedAppointments: number;
  };
  charts: {
    byStatus: Array<{ status: string; count: number }>;
    byService: Array<{ service: string; count: number }>;
    overTime: Array<{ date: string; appointments: number }>;
  };
  recentActivity: ActivityLogItem[];
}

const STATUS_COLORS: Record<string, string> = {
  completed: '#159D91',
  confirmed: '#087F78',
  pending: '#FF8066',
  cancelled: '#94A3B8',
};

export function AdminOverview() {
  const { showToast } = useToast();
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<AdminOverviewResponse>('/api/admin/overview')
      .then(setData)
      .catch((err: unknown) => showToast(err instanceof Error ? err.message : 'Failed to load analytics', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  const statCards = [
    { label: 'Total Users', value: data?.stats.totalUsers ?? 0, icon: <Users className="w-5 h-5" />, bg: 'bg-[#E8F7F4] text-[#087F78]' },
    { label: 'Registered Pets', value: data?.stats.totalPets ?? 0, icon: <PawPrint className="w-5 h-5" />, bg: 'bg-[#E8F7F4] text-[#087F78]' },
    { label: 'Active Vets', value: data?.stats.totalVets ?? 0, icon: <Stethoscope className="w-5 h-5" />, bg: 'bg-[#E8F7F4] text-[#087F78]' },
    { label: 'Appointments', value: data?.stats.totalAppointments ?? 0, icon: <CalendarCheck className="w-5 h-5" />, bg: 'bg-[#E8F7F4] text-[#087F78]' },
    { label: 'Pending', value: data?.stats.pendingAppointments ?? 0, icon: <Clock className="w-5 h-5" />, bg: 'bg-[#FFF3E8] text-[#9E341F]' },
    { label: 'Completed', value: data?.stats.completedAppointments ?? 0, icon: <CheckCircle2 className="w-5 h-5" />, bg: 'bg-[#ECFDF3] text-[#14532D]' },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards computed live from database rows */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-[#DCEBE8] bg-white p-4">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${c.bg}`}>
              {c.icon}
            </div>
            <p className="text-xs font-medium text-[#5B6B74]">{c.label}</p>
            <p className="text-2xl font-bold text-[#263B46] tabular-nums mt-0.5">{c.value}</p>
          </div>
        ))}
      </section>

      {/* Recharts Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 rounded-2xl border border-[#DCEBE8] bg-white p-6">
          <h2 className="text-base font-bold text-[#263B46] mb-1">Appointments Over Time</h2>
          <p className="text-xs text-[#5B6B74] mb-4">Daily scheduled visits across the hospital calendar</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.charts.overTime ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8F7F4" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#5B6B74' }} tickFormatter={(v: string) => v.slice(5)} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#5B6B74' }} />
                <Tooltip />
                <Area type="monotone" dataKey="appointments" stroke="#087F78" fill="#E8F7F4" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-4 rounded-2xl border border-[#DCEBE8] bg-white p-6">
          <h2 className="text-base font-bold text-[#263B46] mb-1">Appointments by Status</h2>
          <p className="text-xs text-[#5B6B74] mb-4">Distribution across workflow stages</p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.charts.byStatus ?? []}
                  dataKey="count"
                  nameKey="status"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={3}
                >
                  {(data?.charts.byStatus ?? []).map((entry) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? '#159D91'} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-3 mt-2 text-xs">
            {(data?.charts.byStatus ?? []).map((s) => (
              <span key={s.status} className="inline-flex items-center gap-1.5 font-medium text-[#263B46] tabular-nums">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: STATUS_COLORS[s.status] ?? '#159D91' }} />
                {s.status}: {s.count}
              </span>
            ))}
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl border border-[#DCEBE8] bg-white p-6">
          <h2 className="text-base font-bold text-[#263B46] mb-1">Appointments by Service</h2>
          <p className="text-xs text-[#5B6B74] mb-4">Most frequently booked clinical departments</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.charts.byService ?? []} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8F7F4" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#5B6B74' }} />
                <YAxis type="category" dataKey="service" width={140} tick={{ fontSize: 11, fill: '#263B46' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#159D91" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-[#DCEBE8] bg-white p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#087F78]" />
            <h2 className="text-base font-bold text-[#263B46]">Recent Activity Feed</h2>
          </div>
          <div className="divide-y divide-[#DCEBE8] max-h-64 overflow-y-auto">
            {(data?.recentActivity ?? []).map((log) => (
              <div key={log.id} className="py-2.5 text-xs">
                <p className="font-semibold text-[#263B46]">
                  {log.actor_name} <span className="font-normal text-[#087F78]">{log.action}</span> {log.entity_type}
                </p>
                <p className="text-[#5B6B74] mt-0.5">{log.details}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
