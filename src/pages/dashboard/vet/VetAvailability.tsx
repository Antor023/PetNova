import React, { useEffect, useState } from 'react';
import { Save, Plus, Trash2 } from 'lucide-react';
import { Button, Skeleton } from '../../../components/ui/CommonUI';
import { DatePickerInput } from '../../../components/ui/DatePickerInput';
import { useToast } from '../../../context/ToastContext';
import { apiRequest } from '../../../lib/api';
import { DAY_FULL_NAMES, formatDisplayDate, getLocalDateStr } from '../../../lib/utils';
import type { VetAvailabilityDay } from '../../../types';

interface TimeOffItem {
  id: string;
  off_date: string;
  reason: string;
}

export function VetAvailability() {
  const { showToast } = useToast();
  const [days, setDays] = useState<VetAvailabilityDay[]>([]);
  const [timeOff, setTimeOff] = useState<TimeOffItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [offDate, setOffDate] = useState('');
  const [offReason, setOffReason] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ availability: VetAvailabilityDay[]; timeOff: TimeOffItem[] }>('/api/vet/availability');
      const map = new Map(res.availability.map((a) => [a.day_of_week, a]));
      const fullWeek = [0, 1, 2, 3, 4, 5, 6].map((dow) =>
        map.get(dow) ?? { day_of_week: dow, start_time: '09:00', end_time: '17:00', slot_minutes: 30, is_active: 0 }
      );
      setDays(fullWeek);
      setTimeOff(res.timeOff);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load availability', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSaveWeek = async () => {
    setSaving(true);
    try {
      await apiRequest('/api/vet/availability', {
        method: 'PUT',
        body: JSON.stringify({ days }),
      });
      showToast('Weekly clinic availability saved', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to save schedule', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddTimeOff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offDate) return;
    try {
      await apiRequest('/api/vet/time-off', {
        method: 'POST',
        body: JSON.stringify({ off_date: offDate, reason: offReason }),
      });
      setOffDate('');
      setOffReason('');
      showToast('Day off added', 'success');
      await load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to add day off', 'error');
    }
  };

  const handleRemoveTimeOff = async (id: string) => {
    await apiRequest(`/api/vet/time-off/${id}`, { method: 'DELETE' });
    await load();
  };

  if (loading) return <Skeleton className="h-72 rounded-2xl" />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-[#263B46]">Weekly Clinic Availability</h2>
        <p className="text-sm text-[#5B6B74]">Configure working hours, slot intervals, and specific dates off. Changes update live owner booking slots immediately.</p>
      </div>

      <div className="rounded-2xl border border-[#DCEBE8] bg-white p-6 space-y-4">
        <div className="divide-y divide-[#DCEBE8]">
          {days.map((d, idx) => (
            <div key={d.day_of_week} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2.5 min-w-[140px] text-sm font-semibold text-[#263B46]">
                <input
                  type="checkbox"
                  checked={d.is_active === 1}
                  onChange={(e) =>
                    setDays((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, is_active: e.target.checked ? 1 : 0 } : item))
                    )
                  }
                  className="h-4 w-4 accent-[#087F78]"
                />
                {DAY_FULL_NAMES[d.day_of_week]}
              </label>

              <div className="flex flex-wrap items-center gap-2 text-sm">
                <input
                  type="time"
                  disabled={d.is_active !== 1}
                  value={d.start_time}
                  onChange={(e) => setDays((prev) => prev.map((item, i) => (i === idx ? { ...item, start_time: e.target.value } : item)))}
                  className="rounded-lg border border-[#DCEBE8] px-2.5 py-1.5 text-xs disabled:opacity-50"
                />
                <span className="text-[#5B6B74]">to</span>
                <input
                  type="time"
                  disabled={d.is_active !== 1}
                  value={d.end_time}
                  onChange={(e) => setDays((prev) => prev.map((item, i) => (i === idx ? { ...item, end_time: e.target.value } : item)))}
                  className="rounded-lg border border-[#DCEBE8] px-2.5 py-1.5 text-xs disabled:opacity-50"
                />
                <select
                  disabled={d.is_active !== 1}
                  value={d.slot_minutes}
                  onChange={(e) => setDays((prev) => prev.map((item, i) => (i === idx ? { ...item, slot_minutes: Number(e.target.value) } : item)))}
                  className="rounded-lg border border-[#DCEBE8] px-2.5 py-1.5 text-xs bg-white disabled:opacity-50"
                >
                  <option value={15}>15 min</option>
                  <option value={20}>20 min</option>
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>60 min</option>
                </select>
              </div>
            </div>
          ))}
        </div>
        <Button onClick={handleSaveWeek} disabled={saving}>
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Weekly Schedule'}
        </Button>
      </div>

      <div className="rounded-2xl border border-[#DCEBE8] bg-white p-6 space-y-4">
        <h3 className="text-lg font-bold text-[#263B46]">Days Off &amp; Continuing Education</h3>
        <form onSubmit={handleAddTimeOff} className="flex flex-wrap items-end gap-3">
          <div className="w-48">
            <label htmlFor="off-date" className="block text-xs font-semibold text-[#263B46] mb-1">Date</label>
            <DatePickerInput
              id="off-date"
              required
              min={getLocalDateStr(0)}
              yearRange={[new Date().getFullYear(), new Date().getFullYear() + 2]}
              value={offDate}
              onChange={setOffDate}
              className="min-h-[40px]"
              ariaLabel="Time off date"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label htmlFor="off-reason" className="block text-xs font-semibold text-[#263B46] mb-1">Reason</label>
            <input id="off-reason" type="text" value={offReason} onChange={(e) => setOffReason(e.target.value)} placeholder="Conference or personal day" className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm min-h-[40px]" />
          </div>
          <Button type="submit" variant="outline" size="sm">
            <Plus className="w-4 h-4" />
            Block Date
          </Button>
        </form>

        {timeOff.length > 0 && (
          <div className="divide-y divide-[#DCEBE8] border border-[#DCEBE8] rounded-xl">
            {timeOff.map((t) => (
              <div key={t.id} className="px-4 py-2.5 flex items-center justify-between text-sm">
                <div>
                  <span className="font-semibold text-[#263B46] tabular-nums">{formatDisplayDate(t.off_date)}</span>
                  {t.reason && <span className="text-[#5B6B74] ml-2">· {t.reason}</span>}
                </div>
                <button type="button" onClick={() => void handleRemoveTimeOff(t.id)} aria-label="Remove day off" className="text-[#C93B2B] p-1.5 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
