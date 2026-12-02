import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, UserPlus, CheckCircle2, XCircle } from 'lucide-react';
import { Button, ConfirmDialog, Modal, StatusBadge } from '../../../components/ui/CommonUI';
import { DatePickerInput } from '../../../components/ui/DatePickerInput';
import { AdminDataTable, type ColumnDef } from './AdminDataTable';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { apiRequest } from '../../../lib/api';
import { calculatePetAge, formatDisplayDate, formatTime12h, getLocalDateStr } from '../../../lib/utils';
import type { Appointment, Pet, UserProfile, UserRole, Veterinarian } from '../../../types';

// ---------------- 1. USERS MODULE ----------------
export function AdminUsersPage() {
  const { user: currentUser, refreshPublic } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('vet');
  const [newPass, setNewPass] = useState('');
  const [newSpec, setNewSpec] = useState('General Veterinary Practice');
  const [newExp, setNewExp] = useState('4');

  const [editing, setEditing] = useState<UserProfile | null>(null);
  const [deleting, setDeleting] = useState<UserProfile | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ users: UserProfile[] }>('/api/admin/users');
      setUsers(res.users);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          full_name: newName,
          email: newEmail,
          phone: newPhone,
          password: newPass,
          role: newRole,
          specialization: newSpec,
          experience_years: Number(newExp),
        }),
      });
      showToast(`${newRole} account created for ${newName}`, 'success');
      setCreateOpen(false);
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewPass('');
      await load();
      await refreshPublic();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Creation failed', 'error');
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await apiRequest(`/api/admin/users/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          full_name: editing.full_name,
          phone: editing.phone,
          role: editing.role,
          is_active: editing.is_active === 1,
        }),
      });
      showToast('User updated', 'success');
      setEditing(null);
      await load();
      await refreshPublic();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await apiRequest(`/api/admin/users/${deleting.id}`, { method: 'DELETE' });
      showToast('User removed', 'info');
      setDeleting(null);
      await load();
      await refreshPublic();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to delete user', 'error');
    }
  };

  const filtered = users.filter((u) => (roleFilter === 'all' ? true : u.role === roleFilter));

  const columns: ColumnDef<UserProfile>[] = [
    {
      key: 'name',
      header: 'Name & Email',
      sortValue: (u) => u.full_name,
      render: (u) => (
        <div>
          <p className="font-semibold text-[#263B46]">{u.full_name}</p>
          <p className="text-xs text-[#5B6B74]">{u.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      sortValue: (u) => u.role,
      render: (u) => <span className="font-semibold text-xs text-[#087F78] capitalize">{u.role}</span>,
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (u) => <span className="text-xs text-[#5B6B74] tabular-nums">{u.phone || '—'}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (u) =>
        u.is_active === 1 ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#14532D]">
            <CheckCircle2 className="w-3.5 h-3.5" /> Active
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#991B1B]">
            <XCircle className="w-3.5 h-3.5" /> Inactive
          </span>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (u) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => setEditing(u)} aria-label={`Edit ${u.full_name}`}>
            <Pencil className="w-4 h-4" />
          </Button>
          <Button size="sm" variant="ghost" className="text-[#C93B2B]" onClick={() => setDeleting(u)} aria-label={`Delete ${u.full_name}`}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminDataTable
        title="Users & Privileged Accounts"
        subtitle="Manage pet owners, provision veterinarians, or promote administrators securely."
        data={filtered}
        columns={columns}
        loading={loading}
        searchText={(u) => `${u.full_name} ${u.email} ${u.role}`}
        filterSlot={
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-lg border border-[#DCEBE8] bg-white px-3 py-2 text-xs font-semibold min-h-[40px]"
          >
            <option value="all">All Roles</option>
            <option value="owner">Owners</option>
            <option value="vet">Veterinarians</option>
            <option value="admin">Administrators</option>
          </select>
        }
        headerAction={
          <Button onClick={() => setCreateOpen(true)}>
            <UserPlus className="w-4 h-4" />
            Add User / Vet
          </Button>
        }
      />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Provision User / Veterinarian">
        <form onSubmit={handleCreate} className="space-y-4">
          {currentUser?.is_demo === 1 && (
            <p className="text-xs text-[#9E341F] bg-[#FFF3E8] border border-[#F6CFA8] rounded-lg p-3">
              Demo Mode: New sandbox emails must end with <code>.invalid</code> (e.g., <code>dr.tanvir@demo.petnova.invalid</code>).
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="nu-name" className="block text-xs font-semibold text-[#263B46] mb-1">Full Name</label>
              <input id="nu-name" type="text" required value={newName} onChange={(e) => setNewName(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm min-h-[40px]" />
            </div>
            <div>
              <label htmlFor="nu-role" className="block text-xs font-semibold text-[#263B46] mb-1">Role</label>
              <select id="nu-role" value={newRole} onChange={(e) => setNewRole(e.target.value as UserRole)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm bg-white min-h-[40px]">
                <option value="vet">Veterinarian</option>
                <option value="owner">Pet Owner</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="nu-email" className="block text-xs font-semibold text-[#263B46] mb-1">Email</label>
              <input id="nu-email" type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm min-h-[40px]" placeholder={currentUser?.is_demo === 1 ? 'clinician@demo.petnova.invalid' : 'clinician@petnova.org'} />
            </div>
            <div>
              <label htmlFor="nu-phone" className="block text-xs font-semibold text-[#263B46] mb-1">Phone</label>
              <input id="nu-phone" type="tel" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm min-h-[40px]" />
            </div>
          </div>
          <div>
            <label htmlFor="nu-pw" className="block text-xs font-semibold text-[#263B46] mb-1">Initial Password (min 8 chars)</label>
            <input id="nu-pw" type="password" required minLength={8} value={newPass} onChange={(e) => setNewPass(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm min-h-[40px]" />
          </div>
          {newRole === 'vet' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#DCEBE8]">
              <div>
                <label htmlFor="nu-spec" className="block text-xs font-semibold text-[#263B46] mb-1">Specialization</label>
                <input id="nu-spec" type="text" value={newSpec} onChange={(e) => setNewSpec(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm min-h-[40px]" />
              </div>
              <div>
                <label htmlFor="nu-exp" className="block text-xs font-semibold text-[#263B46] mb-1">Years Experience</label>
                <input id="nu-exp" type="number" min={0} value={newExp} onChange={(e) => setNewExp(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm min-h-[40px]" />
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create Account</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit User">
        {editing && (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#263B46] mb-1">Full Name</label>
              <input type="text" required value={editing.full_name} onChange={(e) => setEditing({ ...editing, full_name: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm min-h-[40px]" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263B46] mb-1">Role</label>
              <select value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value as UserRole })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm bg-white min-h-[40px]">
                <option value="owner">Pet Owner</option>
                <option value="vet">Veterinarian</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={editing.is_active === 1} onChange={(e) => setEditing({ ...editing, is_active: e.target.checked ? 1 : 0 })} className="accent-[#087F78]" />
              Account Active
            </label>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit">Save User</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete User"
        message={`Delete user ${deleting?.full_name}? This removes their profile and associated owned records.`}
        confirmLabel="Delete"
        destructive
      />
    </>
  );
}

// ---------------- 2. PETS MODULE ----------------
export function AdminPetsPage() {
  const { showToast } = useToast();
  const [pets, setPets] = useState<Pet[]>([]);
  const [owners, setOwners] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [speciesFilter, setSpeciesFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Pet | null>(null);
  const [deleting, setDeleting] = useState<Pet | null>(null);

  const [form, setForm] = useState({
    owner_id: '',
    name: '',
    species: 'Dog',
    breed: '',
    date_of_birth: '2022-01-01',
    gender: 'Male' as Pet['gender'],
    weight_kg: '10',
    medical_notes: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [petsRes, usersRes] = await Promise.all([
        apiRequest<{ pets: Pet[] }>('/api/admin/pets'),
        apiRequest<{ users: UserProfile[] }>('/api/admin/users'),
      ]);
      setPets(petsRes.pets);
      const onlyOwners = usersRes.users.filter((u) => u.role === 'owner');
      setOwners(onlyOwners);
      if (onlyOwners.length > 0 && !form.owner_id) {
        setForm((prev) => ({ ...prev, owner_id: onlyOwners[0].id }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({
      owner_id: owners[0]?.id ?? '',
      name: '',
      species: 'Dog',
      breed: '',
      date_of_birth: '2022-01-01',
      gender: 'Male',
      weight_kg: '10',
      medical_notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Pet) => {
    setEditing(p);
    setForm({
      owner_id: p.owner_id,
      name: p.name,
      species: p.species,
      breed: p.breed,
      date_of_birth: p.date_of_birth,
      gender: p.gender,
      weight_kg: String(p.weight_kg),
      medical_notes: p.medical_notes,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await apiRequest(`/api/admin/pets/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ ...form, weight_kg: Number(form.weight_kg) }),
        });
        showToast('Pet updated', 'success');
      } else {
        await apiRequest('/api/admin/pets', {
          method: 'POST',
          body: JSON.stringify({ ...form, weight_kg: Number(form.weight_kg) }),
        });
        showToast('Pet added', 'success');
      }
      setModalOpen(false);
      await load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to save pet', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    await apiRequest(`/api/admin/pets/${deleting.id}`, { method: 'DELETE' });
    showToast('Pet deleted', 'info');
    setDeleting(null);
    await load();
  };

  const filtered = pets.filter((p) => (speciesFilter === 'all' ? true : p.species === speciesFilter));

  const columns: ColumnDef<Pet>[] = [
    { key: 'name', header: 'Pet', sortValue: (p) => p.name, render: (p) => <span className="font-semibold text-[#263B46]">{p.name}</span> },
    { key: 'species', header: 'Species / Breed', sortValue: (p) => p.species, render: (p) => <span className="text-xs text-[#5B6B74]">{p.species} · {p.breed || 'Mixed'}</span> },
    { key: 'owner', header: 'Owner', sortValue: (p) => p.owner_name ?? '', render: (p) => <span className="text-xs text-[#263B46]">{p.owner_name}</span> },
    { key: 'age', header: 'Age & Weight', render: (p) => <span className="text-xs tabular-nums text-[#5B6B74]">{calculatePetAge(p.date_of_birth)} · {p.weight_kg} kg</span> },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}><Pencil className="w-4 h-4" /></Button>
          <Button size="sm" variant="ghost" className="text-[#C93B2B]" onClick={() => setDeleting(p)} aria-label={`Delete ${p.name}`}><Trash2 className="w-4 h-4" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminDataTable
        title="Pets Registry"
        subtitle="View, register, update, or remove patient pet profiles."
        data={filtered}
        columns={columns}
        loading={loading}
        searchText={(p) => `${p.name} ${p.species} ${p.breed} ${p.owner_name ?? ''}`}
        filterSlot={
          <select aria-label="Filter species" value={speciesFilter} onChange={(e) => setSpeciesFilter(e.target.value)} className="rounded-lg border border-[#DCEBE8] bg-white px-3 py-2 text-xs font-semibold min-h-[40px]">
            <option value="all">All Species</option>
            <option value="Dog">Dog</option>
            <option value="Cat">Cat</option>
            <option value="Rabbit">Rabbit</option>
            <option value="Bird">Bird</option>
          </select>
        }
        headerAction={<Button onClick={openAdd}><Plus className="w-4 h-4" />Add Pet</Button>}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Pet' : 'Add Pet'}>
        <form onSubmit={handleSave} className="space-y-3">
          {!editing && (
            <div>
              <label className="block text-xs font-semibold text-[#263B46] mb-1">Owner</label>
              <select value={form.owner_id} onChange={(e) => setForm({ ...form, owner_id: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm bg-white min-h-[40px]">
                {owners.map((o) => <option key={o.id} value={o.id}>{o.full_name} ({o.email})</option>)}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs font-semibold mb-1">Name</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
            <div><label className="block text-xs font-semibold mb-1">Species</label><input required value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs font-semibold mb-1">Breed</label><input value={form.breed} onChange={(e) => setForm({ ...form, breed: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
            <div><label className="block text-xs font-semibold mb-1">Weight (kg)</label><input type="number" step="0.1" min="0.1" required value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="admin-pet-dob" className="block text-xs font-semibold mb-1">Birth Date</label>
              <DatePickerInput
                id="admin-pet-dob"
                required
                max={getLocalDateStr(0)}
                yearRange={[new Date().getFullYear() - 30, new Date().getFullYear()]}
                value={form.date_of_birth}
                onChange={(val) => setForm({ ...form, date_of_birth: val })}
                placeholder="Select birth date"
                ariaLabel="Birth Date"
              />
            </div>
            <div><label className="block text-xs font-semibold mb-1">Gender</label><select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as Pet['gender'] })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm bg-white min-h-[42px]"><option value="Male">Male</option><option value="Female">Female</option><option value="Unknown">Unknown</option></select></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Pet</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDelete} title="Remove Pet" message={`Remove ${deleting?.name} from the clinic registry?`} confirmLabel="Remove" destructive />
    </>
  );
}

// ---------------- 3. VETERINARIANS MODULE ----------------
export function AdminVetsPage() {
  const { refreshPublic } = useAuth();
  const { showToast } = useToast();
  const [vets, setVets] = useState<Veterinarian[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Veterinarian | null>(null);
  const [deleting, setDeleting] = useState<Veterinarian | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ veterinarians: Veterinarian[] }>('/api/admin/veterinarians');
      setVets(res.veterinarians);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await apiRequest(`/api/admin/veterinarians/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ ...editing, is_active: editing.is_active === 1 }),
      });
      showToast('Veterinarian updated', 'success');
      setEditing(null);
      await load();
      await refreshPublic();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to update veterinarian', 'error');
    }
  };

  const handleDeactivateOrDelete = async () => {
    if (!deleting) return;
    try {
      const res = await apiRequest<{ softDeactivated?: boolean; message?: string }>(`/api/admin/veterinarians/${deleting.id}`, { method: 'DELETE' });
      showToast(res.message || 'Veterinarian removed', res.softDeactivated ? 'info' : 'success');
      setDeleting(null);
      await load();
      await refreshPublic();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to update veterinarian status', 'error');
    }
  };

  const columns: ColumnDef<Veterinarian>[] = [
    { key: 'name', header: 'Clinician', sortValue: (v) => v.full_name, render: (v) => <div><p className="font-semibold text-[#263B46]">{v.full_name}</p><p className="text-xs text-[#087F78]">{v.specialization}</p></div> },
    { key: 'exp', header: 'Experience', sortValue: (v) => v.experience_years, render: (v) => <span className="text-xs tabular-nums">{v.experience_years} yrs</span> },
    { key: 'fee', header: 'Consult Fee', sortValue: (v) => v.consultation_fee, render: (v) => <span className="text-xs font-semibold tabular-nums">BDT {v.consultation_fee}</span> },
    { key: 'active', header: 'Status', render: (v) => <span className={`text-xs font-semibold ${v.is_active === 1 ? 'text-[#14532D]' : 'text-[#991B1B]'}`}>{v.is_active === 1 ? 'Active' : 'Deactivated'}</span> },
    {
      key: 'actions',
      header: 'Actions',
      render: (v) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => setEditing(v)} aria-label={`Edit ${v.full_name}`}><Pencil className="w-4 h-4" /></Button>
          <Button size="sm" variant="ghost" className="text-[#C93B2B]" onClick={() => setDeleting(v)} aria-label={`Deactivate or remove ${v.full_name}`}><Trash2 className="w-4 h-4" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminDataTable
        title="Veterinarians"
        subtitle="Manage clinicians. Vets with past appointments are safely deactivated rather than deleted to preserve medical history."
        data={vets}
        columns={columns}
        loading={loading}
        searchText={(v) => `${v.full_name} ${v.specialization} ${v.qualifications}`}
      />

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit Veterinarian">
        {editing && (
          <form onSubmit={handleUpdate} className="space-y-3">
            <div><label className="block text-xs font-semibold mb-1">Full Name</label><input required value={editing.full_name} onChange={(e) => setEditing({ ...editing, full_name: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
            <div><label className="block text-xs font-semibold mb-1">Specialization</label><input required value={editing.specialization} onChange={(e) => setEditing({ ...editing, specialization: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-xs font-semibold mb-1">Experience (yrs)</label><input type="number" min={0} value={editing.experience_years} onChange={(e) => setEditing({ ...editing, experience_years: Number(e.target.value) })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
              <div><label className="block text-xs font-semibold mb-1">Consult Fee (BDT)</label><input type="number" min={0} value={editing.consultation_fee} onChange={(e) => setEditing({ ...editing, consultation_fee: Number(e.target.value) })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" /></div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={editing.is_active === 1} onChange={(e) => setEditing({ ...editing, is_active: e.target.checked ? 1 : 0 })} className="accent-[#087F78]" />
              Clinician Active for Bookings
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDeactivateOrDelete}
        title="Deactivate or Delete Veterinarian"
        message={`If ${deleting?.full_name} has existing appointments, they will be soft-deactivated to preserve medical history; otherwise their record will be removed.`}
        confirmLabel="Proceed"
        destructive
      />
    </>
  );
}

// ---------------- 4. APPOINTMENTS MODULE ----------------
export function AdminAppointmentsPage() {
  const { showToast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [vets, setVets] = useState<Veterinarian[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [deleting, setDeleting] = useState<Appointment | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [aRes, vRes] = await Promise.all([
        apiRequest<{ appointments: Appointment[] }>('/api/admin/appointments'),
        apiRequest<{ veterinarians: Veterinarian[] }>('/api/admin/veterinarians'),
      ]);
      setAppointments(aRes.appointments);
      setVets(vRes.veterinarians);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await apiRequest(`/api/admin/appointments/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ vet_id: editing.vet_id, status: editing.status }),
      });
      showToast('Appointment updated', 'success');
      setEditing(null);
      await load();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to update appointment', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    await apiRequest(`/api/admin/appointments/${deleting.id}`, { method: 'DELETE' });
    showToast('Appointment deleted', 'info');
    setDeleting(null);
    await load();
  };

  const filtered = appointments.filter((a) => (statusFilter === 'all' ? true : a.status === statusFilter));

  const columns: ColumnDef<Appointment>[] = [
    {
      key: 'pet',
      header: 'Patient & Owner',
      sortValue: (a) => a.pet_name ?? '',
      render: (a) => (
        <div>
          <p className="font-semibold text-[#263B46]">{a.pet_name}</p>
          <p className="text-xs text-[#5B6B74]">{a.owner_name}</p>
        </div>
      ),
    },
    { key: 'service', header: 'Service', sortValue: (a) => a.service_name ?? '', render: (a) => <span className="text-xs text-[#263B46]">{a.service_name}</span> },
    { key: 'vet', header: 'Veterinarian', sortValue: (a) => a.vet_name ?? '', render: (a) => <span className="text-xs text-[#087F78] font-medium">{a.vet_name}</span> },
    { key: 'date', header: 'Schedule', sortValue: (a) => `${a.appointment_date} ${a.start_time}`, render: (a) => <span className="text-xs tabular-nums">{formatDisplayDate(a.appointment_date)} · {formatTime12h(a.start_time)}</span> },
    { key: 'status', header: 'Status', sortValue: (a) => a.status, render: (a) => <StatusBadge status={a.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (a) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => setEditing(a)} aria-label="Manage appointment"><Pencil className="w-4 h-4" /></Button>
          <Button size="sm" variant="ghost" className="text-[#C93B2B]" onClick={() => setDeleting(a)} aria-label="Delete appointment"><Trash2 className="w-4 h-4" /></Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminDataTable
        title="All Appointments"
        subtitle="Reassign veterinarians, update statuses, or resolve scheduling conflicts."
        data={filtered}
        columns={columns}
        loading={loading}
        searchText={(a) => `${a.pet_name ?? ''} ${a.owner_name ?? ''} ${a.vet_name ?? ''} ${a.service_name ?? ''}`}
        filterSlot={
          <select aria-label="Filter status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-[#DCEBE8] bg-white px-3 py-2 text-xs font-semibold min-h-[40px]">
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        }
      />

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Manage Appointment">
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <p className="text-sm text-[#5B6B74]">
              {editing.pet_name} ({editing.service_name}) on {formatDisplayDate(editing.appointment_date)} at {formatTime12h(editing.start_time)}
            </p>
            <div>
              <label className="block text-xs font-semibold mb-1">Assigned Veterinarian</label>
              <select value={editing.vet_id} onChange={(e) => setEditing({ ...editing, vet_id: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm bg-white">
                {vets.map((v) => <option key={v.id} value={v.id}>{v.full_name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Status</label>
              <select value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value as Appointment['status'] })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm bg-white">
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit">Update Appointment</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={handleDelete} title="Delete Appointment" message="Delete this appointment record permanently?" confirmLabel="Delete" destructive />
    </>
  );
}
