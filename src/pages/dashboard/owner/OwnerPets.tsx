import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, Eye, Upload } from 'lucide-react';
import { Button, ConfirmDialog, EmptyState, Modal, SafeImage, Skeleton } from '../../../components/ui/CommonUI';
import { DatePickerInput } from '../../../components/ui/DatePickerInput';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { apiRequest } from '../../../lib/api';
import { calculatePetAge, formatDisplayDate, getLocalDateStr } from '../../../lib/utils';
import type { Pet } from '../../../types';

interface PetFormState {
  name: string;
  species: string;
  breed: string;
  date_of_birth: string;
  gender: 'Male' | 'Female' | 'Unknown';
  weight_kg: string;
  photo_url: string;
  medical_notes: string;
}

const EMPTY_FORM: PetFormState = {
  name: '',
  species: 'Dog',
  breed: '',
  date_of_birth: '',
  gender: 'Male',
  weight_kg: '',
  photo_url: '',
  medical_notes: '',
};

export function OwnerPets() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPet, setEditingPet] = useState<Pet | null>(null);
  const [viewingPet, setViewingPet] = useState<Pet | null>(null);
  const [deletingPet, setDeletingPet] = useState<Pet | null>(null);
  const [form, setForm] = useState<PetFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadPets = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ pets: Pet[] }>('/api/owner/pets');
      setPets(res.pets);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to load pets', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPets();
  }, []);

  useEffect(() => {
    if (searchParams.get('add') === '1') {
      openAdd();
      searchParams.delete('add');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const openAdd = () => {
    setEditingPet(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p: Pet) => {
    setEditingPet(p);
    setForm({
      name: p.name,
      species: p.species,
      breed: p.breed,
      date_of_birth: p.date_of_birth,
      gender: p.gender,
      weight_kg: String(p.weight_kg),
      photo_url: p.photo_url,
      medical_notes: p.medical_notes,
    });
    setModalOpen(true);
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Please select a JPG, PNG, or WebP image.', 'error');
      return;
    }
    const maxMb = user?.is_demo === 1 ? 1 : 2;
    if (file.size > maxMb * 1024 * 1024) {
      showToast(`Photo must be smaller than ${maxMb} MB.`, 'error');
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await apiRequest<{ url: string }>('/api/upload', {
        method: 'POST',
        body: JSON.stringify({ dataUrl, category: 'pet' }),
      });
      setForm((prev) => ({ ...prev, photo_url: res.url }));
      showToast('Pet photo uploaded', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Photo upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.date_of_birth) {
      showToast('Please select a date of birth.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        weight_kg: Number(form.weight_kg),
      };
      if (editingPet) {
        await apiRequest(`/api/owner/pets/${editingPet.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        showToast(`${form.name} updated`, 'success');
      } else {
        await apiRequest('/api/owner/pets', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast(`${form.name} added to your profile`, 'success');
      }
      setModalOpen(false);
      await loadPets();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to save pet', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingPet) return;
    setSaving(true);
    try {
      await apiRequest(`/api/owner/pets/${deletingPet.id}`, { method: 'DELETE' });
      showToast(`${deletingPet.name} removed`, 'info');
      setDeletingPet(null);
      await loadPets();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to delete pet', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#263B46]">My Pets</h2>
          <p className="text-sm text-[#5B6B74]">Keep your pets’ weights, allergies, and photos current for faster clinic check-ins.</p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add New Pet
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : pets.length === 0 ? (
        <EmptyState
          title="No pets added yet"
          description="Add your first dog, cat, rabbit, or companion animal to start booking appointments."
          action={<Button onClick={openAdd}>Add Your First Pet</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pets.map((pet) => (
            <article key={pet.id} className="rounded-2xl border border-[#DCEBE8] bg-white overflow-hidden flex flex-col">
              <div className="aspect-[4/3] bg-[#E8F7F4] overflow-hidden">
                <SafeImage
                  src={pet.photo_url}
                  alt={`${pet.name}, ${pet.species}`}
                  className="w-full h-full object-cover"
                  fallbackLabel={`${pet.name} (${pet.species})`}
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-[#263B46]">{pet.name}</h3>
                      <p className="text-xs font-medium text-[#087F78]">
                        {pet.species} · {pet.breed || 'Mixed Breed'}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#5B6B74] tabular-nums">
                      {pet.weight_kg} kg
                    </span>
                  </div>
                  <p className="text-xs text-[#5B6B74] mt-2">
                    Age: {calculatePetAge(pet.date_of_birth)} · Gender: {pet.gender}
                  </p>
                  {pet.medical_notes && (
                    <p className="text-xs text-[#5B6B74] mt-2 line-clamp-2">{pet.medical_notes}</p>
                  )}
                </div>

                <div className="mt-5 pt-4 border-t border-[#DCEBE8] flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setViewingPet(pet)} aria-label={`View ${pet.name}`}>
                    <Eye className="w-4 h-4" />
                    View
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => openEdit(pet)} aria-label={`Edit ${pet.name}`}>
                    <Pencil className="w-4 h-4" />
                    Edit
                  </Button>
                  <Button variant="ghost" size="sm" className="text-[#C93B2B] hover:bg-[#FEF2F2] ml-auto" onClick={() => setDeletingPet(pet)} aria-label={`Delete ${pet.name}`}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPet ? `Edit ${editingPet.name}` : 'Add New Pet'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-xl border border-[#DCEBE8] overflow-hidden bg-[#E8F7F4] shrink-0">
              <SafeImage src={form.photo_url} alt="Pet preview" className="w-full h-full object-cover" fallbackLabel="Photo" />
            </div>
            <div>
              <label
                htmlFor="pet-photo-upload"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#087F78] text-xs font-semibold text-[#087F78] hover:bg-[#E8F7F4] cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                {uploading ? 'Uploading...' : 'Upload Photo'}
              </label>
              <input
                id="pet-photo-upload"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoSelect}
                className="sr-only"
              />
              <p className="text-[11px] text-[#5B6B74] mt-1">
                JPG, PNG, or WebP (max {user?.is_demo === 1 ? '1 MB in demo' : '2 MB'}).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pet-name" className="block text-sm font-semibold text-[#263B46] mb-1">Pet Name</label>
              <input id="pet-name" type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm min-h-[42px]" />
            </div>
            <div>
              <label htmlFor="pet-species" className="block text-sm font-semibold text-[#263B46] mb-1">Animal Type</label>
              <select id="pet-species" value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm bg-white min-h-[42px]">
                <option value="Dog">Dog</option>
                <option value="Cat">Cat</option>
                <option value="Rabbit">Rabbit</option>
                <option value="Bird">Bird</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pet-breed" className="block text-sm font-semibold text-[#263B46] mb-1">Breed</label>
              <input id="pet-breed" type="text" value={form.breed} onChange={(e) => setForm({ ...form, breed: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm min-h-[42px]" placeholder="e.g. Golden Retriever" />
            </div>
            <div>
              <label htmlFor="pet-dob" className="block text-sm font-semibold text-[#263B46] mb-1">Date of Birth</label>
              <DatePickerInput
                id="pet-dob"
                required
                max={getLocalDateStr(0)}
                yearRange={[new Date().getFullYear() - 30, new Date().getFullYear()]}
                value={form.date_of_birth}
                onChange={(val) => setForm({ ...form, date_of_birth: val })}
                placeholder="Select birth date"
                ariaLabel="Date of Birth"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pet-gender" className="block text-sm font-semibold text-[#263B46] mb-1">Gender</label>
              <select id="pet-gender" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as PetFormState['gender'] })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm bg-white min-h-[42px]">
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Unknown">Unknown</option>
              </select>
            </div>
            <div>
              <label htmlFor="pet-weight" className="block text-sm font-semibold text-[#263B46] mb-1">Weight (kg)</label>
              <input id="pet-weight" type="number" step="0.1" min="0.1" required value={form.weight_kg} onChange={(e) => setForm({ ...form, weight_kg: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm min-h-[42px]" />
            </div>
          </div>

          <div>
            <label htmlFor="pet-notes" className="block text-sm font-semibold text-[#263B46] mb-1">Medical &amp; Behavioral Notes</label>
            <textarea id="pet-notes" rows={3} value={form.medical_notes} onChange={(e) => setForm({ ...form, medical_notes: e.target.value })} className="w-full rounded-lg border border-[#DCEBE8] px-3 py-2 text-sm" placeholder="Allergies, diet, or comfort preferences" />
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={saving || uploading}>{saving ? 'Saving...' : editingPet ? 'Save Changes' : 'Add Pet'}</Button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal open={Boolean(viewingPet)} onClose={() => setViewingPet(null)} title={viewingPet?.name ?? 'Pet Profile'}>
        {viewingPet && (
          <div className="space-y-4 text-sm">
            <div className="aspect-[16/9] rounded-xl overflow-hidden bg-[#E8F7F4]">
              <SafeImage src={viewingPet.photo_url} alt={viewingPet.name} className="w-full h-full object-cover" fallbackLabel={viewingPet.name} />
            </div>
            <dl className="grid grid-cols-2 gap-3">
              <div><dt className="text-xs text-[#5B6B74]">Species &amp; Breed</dt><dd className="font-semibold text-[#263B46]">{viewingPet.species} · {viewingPet.breed || 'Mixed'}</dd></div>
              <div><dt className="text-xs text-[#5B6B74]">Age (DOB)</dt><dd className="font-semibold text-[#263B46]">{calculatePetAge(viewingPet.date_of_birth)} ({formatDisplayDate(viewingPet.date_of_birth)})</dd></div>
              <div><dt className="text-xs text-[#5B6B74]">Gender</dt><dd className="font-semibold text-[#263B46]">{viewingPet.gender}</dd></div>
              <div><dt className="text-xs text-[#5B6B74]">Weight</dt><dd className="font-semibold text-[#263B46] tabular-nums">{viewingPet.weight_kg} kg</dd></div>
            </dl>
            <div className="rounded-xl bg-[#F7FBFA] border border-[#DCEBE8] p-4">
              <p className="text-xs font-semibold text-[#087F78]">Medical Notes</p>
              <p className="text-sm text-[#263B46] mt-1">{viewingPet.medical_notes || 'No special medical notes recorded.'}</p>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingPet)}
        onClose={() => setDeletingPet(null)}
        onConfirm={handleDelete}
        title="Remove Pet Profile"
        message={`Are you sure you want to remove ${deletingPet?.name}? Associated appointments and medical history will also be removed.`}
        confirmLabel="Remove Pet"
        destructive
        loading={saving}
      />
    </div>
  );
}
