import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Save } from 'lucide-react';
import { Button, ConfirmDialog, Modal, Skeleton, StatusBadge } from '../../../components/ui/CommonUI';
import { AdminDataTable, type ColumnDef } from './AdminDataTable';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { apiRequest } from '../../../lib/api';
import { formatDisplayDate } from '../../../lib/utils';
import type { ContactMessage, HospitalSettings, MedicalRecord, ServiceItem } from '../../../types';

// ---------------- 5. SERVICES MODULE ----------------
export function AdminServicesPage() {
  const { refreshPublic } = useAuth();
  const { showToast } = useToast();
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [deleting, setDeleting] = useState<ServiceItem | null>(null);
  const [form, setForm] = useState({
    name: '',
    short_description: '',
    full_description: '',
    price_min: '50',
    price_max: '120',
    duration_minutes: '30',
    is_active: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ services: ServiceItem[] }>('/api/admin/services');
      setServices(res.services);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', short_description: '', full_description: '', price_min: '50', price_max: '120', duration_minutes: '30', is_active: true });
    setModalOpen(true);
  };

  const openEdit = (s: ServiceItem) => {
    setEditing(s);
    setForm({
      name: s.name,
      short_description: s.short_description,
      full_description: s.full_description,
      price_min: String(s.price_min),
      price_max: String(s.price_max),
      duration_minutes: String(s.duration_minutes),
      is_active: s.is_active === 1,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      price_min: Number(form.price_min),
      price_max: Number(form.price_max),
      duration_minutes: Number(form.duration_minutes),
    };
    if (editing) {
      await apiRequest(`/api/admin/services/${editing.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      showToast('Service updated', 'success');
    } else {
      await apiRequest('/api/admin/services', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Service created', 'success');
    }
    setModalOpen(false);
    await load();
    await refreshPublic();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const res = await apiRequest<{ softDeactivated?: boolean; message?: string }>(`/api/admin/services/${deleting.id}`, { method: 'DELETE' });
    showToast(res.message || 'Service removed', res.softDeactivated ? 'info' : 'success');
    setDeleting(null);
    await load();
    await refreshPublic();
  };

  const columns: ColumnDef<ServiceItem>[] = [
    { key: 'name', header: 'Service', sortValue: (s) => s.name, render: (s) => <div><p className="font-semibold text-[#263B46]">{s.name}</p><p className="text-xs text-[#5B6B74] line-clamp-1">{s.short_description}</p></div> },
    { key: 'price', header: 'Fee Range', sortValue: (s) => s.price_min, render: (s) => <span className="text-xs font-semibold text-[#087F78] tabular-nums">BDT {s.price_min}–{s.price_max}</span> },
    { key: 'duration', header: 'Duration', sortValue: (s) => s.duration_minutes, render: (s) => <span className="text-xs tabular-nums">{s.duration_minutes} min</span> },
    { key: 'active', header: 'Status', render: (s) => <span className={`text-xs font-semibold ${s.is_active === 1 ? 'text-[#14532D]' : 'text-[#991B1B]'}`}>{s.is_active === 1 ? 'Active' : 'Inactive'}</span> },
    {
      key: 'actions',
      header: 'Actions',
      render: (s) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => openEdit(s)} aria-label={`Edit ${s.name}`}><Pencil className="w-4 h-4" /></Button>
          <Button size="sm" variant="ghost" className="text-[#C93B2B]" onClick={() => setDeleting(s)} aria-label={`Deactivate or delete ${s.name}`}><Trash2 className="w-4 h-4" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminDataTable
        title="Veterinary Services"
        subtitle="Add, edit, or deactivate hospital offerings. Services linked to past bookings are deactivated rather than deleted."
        data={services}
        columns={columns}
        loading={loading}
        searchText={(s) => `${s.name} ${s.short_description}`}
        headerAction={<Button onClick={openAdd}><Plus className="w-4 h-4" />Add Service</Button>}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Service' : 'Add Service'}>
        <form onSubmit={handleSave} className="space-y-3">
          <div><label className="block text-xs font-semibold mb-1">Service Name</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-semibold mb-1">Short Description</label><textarea required rows={2} value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="block text-xs font-semibold mb-1">Min Fee (BDT)</label><input type="number" min={0} required value={form.price_min} onChange={(e) => setForm({ ...form, price_min: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
            <div><label className="block text-xs font-semibold mb-1">Max Fee (BDT)</label><input type="number" min={0} required value={form.price_max} onChange={(e) => setForm({ ...form, price_max: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
            <div><label className="block text-xs font-semibold mb-1">Duration (m)</label><input type="number" min={5} required value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
          </div>
          {editing && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="accent-[#087F78]" />
              Service Active
            </label>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Service</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDelete} title="Deactivate or Delete Service" message={`Services with historical bookings will be deactivated instead of erased so invoices and charts remain accurate.`} confirmLabel="Proceed" destructive />
    </>
  );
}

// ---------------- 6. MEDICAL RECORDS MODULE ----------------
export function AdminMedicalRecordsPage() {
  const { showToast } = useToast();
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<MedicalRecord | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ records: MedicalRecord[] }>('/api/admin/medical-records');
      setRecords(res.records);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleDelete = async () => {
    if (!deleting) return;
    await apiRequest(`/api/admin/medical-records/${deleting.id}`, { method: 'DELETE' });
    showToast('Medical record deleted', 'info');
    setDeleting(null);
    await load();
  };

  const columns: ColumnDef<MedicalRecord>[] = [
    { key: 'pet', header: 'Patient & Owner', sortValue: (r) => r.pet_name ?? '', render: (r) => <div><p className="font-semibold text-[#263B46]">{r.pet_name}</p><p className="text-xs text-[#5B6B74]">{r.owner_name}</p></div> },
    { key: 'diag', header: 'Diagnosis & Treatment', render: (r) => <div><p className="text-sm font-semibold text-[#263B46]">{r.diagnosis}</p><p className="text-xs text-[#5B6B74]">{r.treatment}</p></div> },
    { key: 'vet', header: 'Clinician', sortValue: (r) => r.vet_name ?? '', render: (r) => <span className="text-xs text-[#087F78]">{r.vet_name}</span> },
    { key: 'date', header: 'Visit Date', sortValue: (r) => r.visit_date, render: (r) => <span className="text-xs tabular-nums">{formatDisplayDate(r.visit_date)}</span> },
    { key: 'actions', header: 'Actions', render: (r) => <Button size="sm" variant="ghost" className="text-[#C93B2B]" onClick={() => setDeleting(r)} aria-label="Delete record"><Trash2 className="w-4 h-4" /></Button> },
  ];

  return (
    <>
      <AdminDataTable
        title="Medical Records Audit"
        subtitle="Hospital-wide consultation records authored by clinicians."
        data={records}
        columns={columns}
        loading={loading}
        searchText={(r) => `${r.pet_name ?? ''} ${r.owner_name ?? ''} ${r.diagnosis} ${r.vet_name ?? ''}`}
      />
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDelete} title="Delete Medical Record" message="Remove this medical consultation record?" confirmLabel="Delete" destructive />
    </>
  );
}

// ---------------- 7. CONTACT MESSAGES MODULE ----------------
export function AdminContactMessagesPage() {
  const { showToast } = useToast();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<ContactMessage | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ messages: ContactMessage[] }>('/api/admin/contact-messages');
      setMessages(res.messages);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const updateStatus = async (id: string, status: ContactMessage['status']) => {
    await apiRequest(`/api/admin/contact-messages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    showToast('Inquiry status updated', 'success');
    await load();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    await apiRequest(`/api/admin/contact-messages/${deleting.id}`, { method: 'DELETE' });
    showToast('Message deleted', 'info');
    setDeleting(null);
    await load();
  };

  const columns: ColumnDef<ContactMessage>[] = [
    { key: 'sender', header: 'Sender', sortValue: (m) => m.name, render: (m) => <div><p className="font-semibold text-[#263B46]">{m.name}</p><p className="text-xs text-[#5B6B74]">{m.email}</p></div> },
    { key: 'subject', header: 'Inquiry', render: (m) => <div className="max-w-md"><p className="font-semibold text-xs text-[#263B46]">{m.subject}</p><p className="text-xs text-[#5B6B74] line-clamp-2">{m.message}</p></div> },
    { key: 'status', header: 'Status', sortValue: (m) => m.status, render: (m) => <StatusBadge status={m.status} /> },
    {
      key: 'actions',
      header: 'Workflow',
      render: (m) => (
        <div className="flex items-center gap-2">
          <select
            aria-label={`Status for ${m.subject}`}
            value={m.status}
            onChange={(e) => void updateStatus(m.id, e.target.value as ContactMessage['status'])}
            className="rounded-lg border border-[#DCEBE8] bg-white px-2.5 py-1.5 text-xs font-semibold"
          >
            <option value="new">New</option>
            <option value="in_review">In Review</option>
            <option value="resolved">Resolved</option>
          </select>
          <Button size="sm" variant="ghost" className="text-[#C93B2B]" onClick={() => setDeleting(m)} aria-label="Delete message"><Trash2 className="w-4 h-4" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminDataTable
        title="Contact Messages"
        subtitle="Public website inquiries awaiting follow-up."
        data={messages}
        columns={columns}
        loading={loading}
        searchText={(m) => `${m.name} ${m.email} ${m.subject} ${m.message}`}
      />
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDelete} title="Delete Message" message="Delete this contact message permanently?" confirmLabel="Delete" destructive />
    </>
  );
}

// ---------------- 8. HOSPITAL INFORMATION MODULE ----------------
export function AdminHospitalSettingsPage() {
  const { user, refreshPublic, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [settings, setSettings] = useState<HospitalSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiRequest<{ settings: HospitalSettings }>('/api/admin/hospital-settings')
      .then((res) => setSettings(res.settings))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await apiRequest<{ settings: HospitalSettings }>('/api/admin/hospital-settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      setSettings(res.settings);
      await refreshUser();
      await refreshPublic();
      showToast('Hospital information saved', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) return <Skeleton className="h-72 rounded-2xl" />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#263B46]">Hospital Information</h2>
        <p className="text-sm text-[#5B6B74]">
          {user?.is_demo === 1
            ? 'Editing isolated Demo Clinic copy. Production public hospital settings remain untouched.'
            : 'Updates hospital contact info, emergency line, opening hours, and appointment cancellation window across the public site.'}
        </p>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl border border-[#DCEBE8] bg-white p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><label className="block text-xs font-semibold mb-1">Hospital Name</label><input required value={settings.hospital_name} onChange={(e) => setSettings({ ...settings, hospital_name: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-semibold mb-1">Tagline</label><input required value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
        </div>
        <div><label className="block text-xs font-semibold mb-1">Address</label><input required value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div><label className="block text-xs font-semibold mb-1">Main Phone</label><input required value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-semibold mb-1">Emergency Phone</label><input required value={settings.emergency_phone} onChange={(e) => setSettings({ ...settings, emergency_phone: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-semibold mb-1">Email</label><input type="email" required value={settings.email} onChange={(e) => setSettings({ ...settings, email: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2"><label className="block text-xs font-semibold mb-1">Opening Hours</label><input required value={settings.opening_hours} onChange={(e) => setSettings({ ...settings, opening_hours: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
          <div><label className="block text-xs font-semibold mb-1">Cancel Window (hours)</label><input type="number" min={0} max={72} required value={settings.cancellation_window_hours} onChange={(e) => setSettings({ ...settings, cancellation_window_hours: Number(e.target.value) })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
        </div>
        <Button type="submit" disabled={saving}>
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Hospital Information'}
        </Button>
      </form>
    </div>
  );
}
