import { useState } from 'react';
import { useAuthStore } from '../../context/AuthContext';
import { authAPI } from '../../utils/api';
import toast from 'react-hot-toast';

export default function Profile() {
  const { user, updateUser } = useAuthStore();
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);

  const handleProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await authAPI.updateProfile(form);
      updateUser(data.user);
      toast.success('Profile updated!');
    } catch { toast.error('Failed to update.'); }
    finally { setSaving(false); }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return toast.error('Passwords do not match!');
    try {
      await authAPI.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      toast.success('Password changed!');
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) { toast.error(err.response?.data?.message || 'Failed.'); }
  };

  return (
    <div className="max-w-2xl space-y-6 animate-slide-up">
      <div><h1 className="text-2xl font-bold text-white font-display">My Profile</h1><p className="text-slate-500 text-sm mt-1">Manage your account settings</p></div>

      {/* Avatar section */}
      <div className="card p-6 flex items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-400 to-cyan-600 flex items-center justify-center text-gray-900 font-bold text-2xl">{user?.name?.[0]}</div>
        <div>
          <p className="text-lg font-bold text-white">{user?.name}</p>
          <p className="text-slate-400 text-sm capitalize">{user?.role} · {user?.email}</p>
        </div>
      </div>

      {/* Edit Profile */}
      <div className="card p-6">
        <h2 className="font-bold text-white mb-5">Personal Information</h2>
        <form onSubmit={handleProfile} className="space-y-4">
          <div><label className="label">Full Name</label><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+91 99999 99999" /></div>
          <div><label className="label">Email</label><input className="input" value={user?.email} disabled className="input opacity-50 cursor-not-allowed" /></div>
          <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Changes'}</button>
        </form>
      </div>

      {/* Change Password */}
      <div className="card p-6">
        <h2 className="font-bold text-white mb-5">Change Password</h2>
        <form onSubmit={handlePassword} className="space-y-4">
          <div><label className="label">Current Password</label><input type="password" className="input" value={pw.currentPassword} onChange={e => setPw({ ...pw, currentPassword: e.target.value })} required /></div>
          <div><label className="label">New Password</label><input type="password" className="input" value={pw.newPassword} onChange={e => setPw({ ...pw, newPassword: e.target.value })} required /></div>
          <div><label className="label">Confirm New Password</label><input type="password" className="input" value={pw.confirm} onChange={e => setPw({ ...pw, confirm: e.target.value })} required /></div>
          <button type="submit" className="btn-primary">Update Password</button>
        </form>
      </div>
    </div>
  );
}
