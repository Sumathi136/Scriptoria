import { Save, User } from 'lucide-react';
import { useState } from 'react';
import ErrorMessage from '../components/ErrorMessage';
import FormInput from '../components/FormInput';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function ProfileSettingsPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await api.put('/auth/me', { name, newPassword });
      localStorage.setItem('scriptoria_user', JSON.stringify(res.data.user));
      setNewPassword('');
      addToast('Account details updated!', 'success');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
          <User className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Account Settings
          </p>
          <h1 className="text-2xl font-bold text-slate-100">User Profile</h1>
        </div>
      </div>

      <ErrorMessage message={error} />

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-violet-500/20 bg-[#0e0b22]/85 p-6 space-y-4"
      >
        <FormInput
          label="Email Address"
          name="email"
          value={user?.email || ''}
          onChange={() => {}}
          disabled
          helperText="Email cannot be changed."
        />
        <FormInput
          label="Full Name"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <FormInput
          label="New Password (Optional)"
          name="newPassword"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Leave blank to keep current password"
        />
        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-zinc-950 font-semibold text-sm cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
