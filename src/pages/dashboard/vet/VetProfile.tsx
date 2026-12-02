import React, { useEffect, useState } from 'react';
import { Save, Upload } from 'lucide-react';
import { Button, SafeImage, Skeleton } from '../../../components/ui/CommonUI';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { apiRequest } from '../../../lib/api';
import type { Veterinarian } from '../../../types';

export function VetProfile() {
  const { user, refreshUser, refreshPublic } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [bio, setBio] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  useEffect(() => {
    apiRequest<{ vetProfile: Veterinarian }>('/api/vet/overview')
      .then((res) => {
        if (res.vetProfile) {
          setFullName(res.vetProfile.full_name);
          setSpecialization(res.vetProfile.specialization);
          setQualifications(res.vetProfile.qualifications);
          setBio(res.vetProfile.bio);
          setPhotoUrl(res.vetProfile.photo_url);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiRequest<{ url: string }>('/api/upload', {
          method: 'POST',
          body: JSON.stringify({ dataUrl: reader.result, category: 'avatar' }),
        });
        setPhotoUrl(res.url);
        showToast('Photo uploaded. Save profile to apply.', 'success');
      } catch (err: unknown) {
        showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/vet/profile', {
        method: 'PATCH',
        body: JSON.stringify({ full_name: fullName, specialization, qualifications, bio, photo_url: photoUrl }),
      });
      await refreshUser();
      await refreshPublic();
      showToast('Clinician profile updated', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Skeleton className="h-64 rounded-2xl" />;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#263B46]">Clinician Profile</h2>
        <p className="text-sm text-[#5B6B74]">Update your specialization, qualifications, biography, and portrait.</p>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl border border-[#DCEBE8] bg-white p-6 space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-xl border border-[#DCEBE8] overflow-hidden bg-[#E8F7F4] shrink-0">
            <SafeImage src={photoUrl} alt={user?.full_name ?? 'Veterinarian'} className="w-full h-full object-cover" fallbackLabel="Clinician" />
          </div>
          <div>
            <label htmlFor="vet-photo" className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#087F78] text-xs font-semibold text-[#087F78] hover:bg-[#E8F7F4] cursor-pointer">
              <Upload className="w-4 h-4" />
              Upload Portrait
            </label>
            <input id="vet-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhoto} className="sr-only" />
          </div>
        </div>

        <div>
          <label htmlFor="vp-name" className="block text-sm font-semibold text-[#263B46] mb-1">Full Name</label>
          <input id="vp-name" type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2 text-sm min-h-[42px]" />
        </div>
        <div>
          <label htmlFor="vp-spec" className="block text-sm font-semibold text-[#263B46] mb-1">Specialization</label>
          <input id="vp-spec" type="text" required value={specialization} onChange={(e) => setSpecialization(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2 text-sm min-h-[42px]" />
        </div>
        <div>
          <label htmlFor="vp-qual" className="block text-sm font-semibold text-[#263B46] mb-1">Qualifications</label>
          <input id="vp-qual" type="text" value={qualifications} onChange={(e) => setQualifications(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2 text-sm min-h-[42px]" />
        </div>
        <div>
          <label htmlFor="vp-bio" className="block text-sm font-semibold text-[#263B46] mb-1">Clinical Bio</label>
          <textarea id="vp-bio" rows={4} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2 text-sm" />
        </div>
        <Button type="submit" disabled={saving}>
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Clinician Profile'}
        </Button>
      </form>
    </div>
  );
}
