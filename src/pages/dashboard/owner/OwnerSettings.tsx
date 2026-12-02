import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Save, Trash2, KeyRound } from 'lucide-react';
import { Button, ConfirmDialog, SafeImage } from '../../../components/ui/CommonUI';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { apiRequest } from '../../../lib/api';

export function OwnerSettings() {
  const { user, refreshUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url ?? '');
  const [notifyAppts, setNotifyAppts] = useState(user?.notify_appointments === 1);
  const [notifyReminders, setNotifyReminders] = useState(user?.notify_reminders === 1);
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const isDemo = user?.is_demo === 1;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      showToast('Use JPG, PNG, or WebP images only.', 'error');
      return;
    }
    const maxMb = isDemo ? 1 : 2;
    if (file.size > maxMb * 1024 * 1024) {
      showToast(`Image must be under ${maxMb} MB.`, 'error');
      return;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await apiRequest<{ url: string }>('/api/upload', {
        method: 'POST',
        body: JSON.stringify({ dataUrl, category: 'avatar' }),
      });
      setAvatarUrl(res.url);
      showToast('Profile photo uploaded. Save settings to apply.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          full_name: fullName,
          phone,
          avatar_url: avatarUrl,
          notify_appointments: notifyAppts,
          notify_reminders: notifyReminders,
        }),
      });
      await refreshUser();
      showToast('Profile preferences saved', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to save profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwSaving(true);
    try {
      await apiRequest('/api/profile/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Could not change password', 'error');
    } finally {
      setPwSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await apiRequest('/api/profile', { method: 'DELETE' });
      await logout();
      showToast('Your account has been permanently deleted.', 'info');
      navigate('/');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to delete account', 'error');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#263B46]">Profile Settings</h2>
        <p className="text-sm text-[#5B6B74]">Manage your contact details, avatar, and notification preferences.</p>
      </div>

      <form onSubmit={handleSaveProfile} className="rounded-2xl border border-[#DCEBE8] bg-white p-6 space-y-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full border border-[#DCEBE8] overflow-hidden bg-[#E8F7F4] shrink-0">
            <SafeImage src={avatarUrl} alt="Your avatar" className="w-full h-full object-cover" fallbackLabel="Avatar" />
          </div>
          <div>
            <label htmlFor="owner-avatar" className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#087F78] text-xs font-semibold text-[#087F78] hover:bg-[#E8F7F4] cursor-pointer">
              <Upload className="w-4 h-4" />
              Change Photo
            </label>
            <input id="owner-avatar" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarUpload} className="sr-only" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-semibold text-[#263B46] mb-1">Full Name</label>
            <input id="prof-name" type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2 text-sm min-h-[42px]" />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-sm font-semibold text-[#263B46] mb-1">Phone</label>
            <input id="prof-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2 text-sm min-h-[42px]" />
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-[#DCEBE8]">
          <p className="text-sm font-semibold text-[#263B46]">Notification Preferences</p>
          <label className="flex items-center gap-2.5 text-sm text-[#5B6B74]">
            <input type="checkbox" checked={notifyAppts} onChange={(e) => setNotifyAppts(e.target.checked)} className="h-4 w-4 accent-[#087F78]" />
            Appointment status updates (confirmed, rescheduled, cancelled)
          </label>
          <label className="flex items-center gap-2.5 text-sm text-[#5B6B74]">
            <input type="checkbox" checked={notifyReminders} onChange={(e) => setNotifyReminders(e.target.checked)} className="h-4 w-4 accent-[#087F78]" />
            Vaccination due-date reminders
          </label>
        </div>

        <Button type="submit" disabled={saving}>
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Profile'}
        </Button>
      </form>

      <form onSubmit={handleChangePassword} className="rounded-2xl border border-[#DCEBE8] bg-white p-6 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#087F78]" />
          <h3 className="text-lg font-bold text-[#263B46]">Change Password</h3>
        </div>
        {isDemo ? (
          <p className="text-sm text-[#5B6B74]">Password changes are disabled for built-in Demo Mode accounts.</p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cur-pw" className="block text-sm font-semibold text-[#263B46] mb-1">Current Password</label>
                <input id="cur-pw" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2 text-sm min-h-[42px]" />
              </div>
              <div>
                <label htmlFor="new-pw" className="block text-sm font-semibold text-[#263B46] mb-1">New Password (min 8 chars)</label>
                <input id="new-pw" type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full rounded-lg border border-[#DCEBE8] px-3.5 py-2 text-sm min-h-[42px]" />
              </div>
            </div>
            <Button type="submit" variant="outline" disabled={pwSaving}>{pwSaving ? 'Updating...' : 'Update Password'}</Button>
          </>
        )}
      </form>

      <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2]/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-[#991B1B]">Delete Account</h3>
          <p className="text-xs sm:text-sm text-[#5B6B74] mt-0.5">
            {isDemo
              ? 'Demo accounts cannot be deleted. Use "Reset Demo Data" in the top banner instead.'
              : 'Permanently delete your PetNova account, pet profiles, and appointment history.'}
          </p>
        </div>
        <Button variant="danger" size="sm" disabled={isDemo} onClick={() => setDeleteConfirmOpen(true)}>
          <Trash2 className="w-4 h-4" />
          Delete My Account
        </Button>
      </div>

      <ConfirmDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={handleDeleteAccount}
        title="Delete Your Account"
        message="This will permanently erase your profile, pets, and appointments. This action cannot be undone."
        confirmLabel="Yes, Delete My Account"
        destructive
      />
    </div>
  );
}
