import { useState } from 'react';
import { User, Mail, MapPin, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function Profile() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    address: {
      street: user?.address?.street || '',
      city: user?.address?.city || '',
      state: user?.address?.state || '',
      zipCode: user?.address?.zipCode || '',
      country: user?.address?.country || '',
    },
  });
  const [saving, setSaving] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const updateAddr = (field) => (e) => setForm({ ...form, address: { ...form.address, [field]: e.target.value } });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/profile', form);
      toast.success('Profile updated!');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen pt-24">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-10">
          <p className="text-xs font-mono tracking-widest uppercase text-gold-500 mb-2">Account</p>
          <h1 className="section-title">My Profile</h1>
        </div>

        {/* Avatar */}
        <div className="card p-6 mb-6 flex items-center gap-5">
          <div className="w-16 h-16 bg-noir-800 border-2 border-gold-500/30 flex items-center justify-center text-2xl font-display font-bold text-gold-400">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-noir-200">{user?.name}</p>
            <p className="text-sm text-noir-500">{user?.email}</p>
            <span className="text-xs font-mono uppercase tracking-widest text-gold-500 bg-gold-500/10 border border-gold-500/20 px-2 py-0.5 mt-1 inline-block">
              {user?.role}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Personal Info */}
          <div className="card p-6 space-y-5">
            <div className="flex items-center gap-2 mb-1">
              <User size={14} className="text-noir-500" />
              <h2 className="text-xs font-mono uppercase tracking-widest text-noir-400">Personal Information</h2>
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-widest text-noir-500 mb-2">Full Name</label>
              <input value={form.name} onChange={update('name')} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-widest text-noir-500 mb-2">Email</label>
              <input value={user?.email} disabled className="input-field opacity-50 cursor-not-allowed" />
              <p className="text-xs text-noir-600 mt-1">Email cannot be changed</p>
            </div>
          </div>

          {/* Address */}
          <div className="card p-6 space-y-5">
            <div className="flex items-center gap-2 mb-1">
              <MapPin size={14} className="text-noir-500" />
              <h2 className="text-xs font-mono uppercase tracking-widest text-noir-400">Shipping Address</h2>
            </div>
            <input placeholder="Street address" value={form.address.street} onChange={updateAddr('street')} className="input-field" />
            <div className="grid grid-cols-2 gap-4">
              <input placeholder="City" value={form.address.city} onChange={updateAddr('city')} className="input-field" />
              <input placeholder="State" value={form.address.state} onChange={updateAddr('state')} className="input-field" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <input placeholder="ZIP Code" value={form.address.zipCode} onChange={updateAddr('zipCode')} className="input-field" />
              <input placeholder="Country" value={form.address.country} onChange={updateAddr('country')} className="input-field" />
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2">
            {saving ? <><div className="w-4 h-4 border-2 border-noir-700 border-t-noir-950 rounded-full animate-spin" /> Saving...</> : <><Save size={16} /> Save Changes</>}
          </button>
        </form>
      </div>
    </div>
  );
}
