import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Truck, ShieldCheck, ArrowRight, Bike, MapPin, Zap, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function CourierRegister() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    city: 'New Delhi',
    hub: 'LUXE Asia Hub (New Delhi NCR)',
    vehicleType: 'EV Scooter',
    vehicleNumber: '',
    drivingLicense: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const hubsByCity = {
    'New Delhi': ['LUXE Asia Hub (New Delhi NCR)', 'LUXE Vault South Delhi Facility'],
    'Mumbai': ['LUXE Asia Hub (Mumbai BKC)', 'LUXE Western Marine Drive Hub'],
    'Bengaluru': ['LUXE Silicon Corridor Hub (Indiranagar)', 'LUXE Whitefield Dispatch Center'],
    'New York': ['LUXE Vault Hub East (New York)', 'LUXE Manhattan Express Center'],
    'San Francisco': ['LUXE Vault Hub West (San Francisco)', 'LUXE Silicon Valley Logistics Unit'],
  };

  const handleCityChange = (city) => {
    const defaultHub = hubsByCity[city]?.[0] || 'LUXE Regional Logistics Hub';
    setFormData({ ...formData, city, hub: defaultHub });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.name.trim() || !formData.email.trim() || !formData.password || !formData.phone.trim()) {
      setErrorMsg('Please complete all personal and contact fields.');
      return;
    }

    if (!formData.vehicleNumber.trim()) {
      setErrorMsg('Vehicle registration number is required (e.g. DL-01-AB-1234).');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/logistics/courier/register', formData);

      if (data.token) {
        localStorage.setItem('token', data.token);
        if (login) {
          login(data.user, data.token);
        }
      }

      toast.success('Registration successful! Welcome to the LUXE Delivery Fleet.', { icon: '🛵' });
      navigate('/courier');
    } catch (err) {
      console.error('Registration failed:', err);
      const msg = err.response?.data?.message || 'Failed to complete courier registration. Please check your details.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-noir-950 text-slate-900 dark:text-noir-100 pt-28 pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        
        {/* Header Banner */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/10 border border-amber-500/30 rounded-full text-amber-700 dark:text-gold-400 text-xs font-mono uppercase tracking-wider font-bold">
            <Zap size={14} /> Blinkit-Style Instant Delivery Fleet
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight font-display text-slate-900 dark:text-noir-50">
            Join the LUXE Courier Partner Fleet
          </h1>
          <p className="text-sm text-slate-600 dark:text-noir-400 max-w-xl mx-auto leading-relaxed">
            Deliver verified luxury timepieces, couture fashion, and high-precision electronics. Enjoy flexible shifts, instant delivery payouts in ₹, and white-glove route efficiency.
          </p>
        </div>

        {/* Benefits Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 rounded-2xl shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
              <Zap size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-noir-100">Instant Escrow Payouts</p>
              <p className="text-[11px] text-slate-500 dark:text-noir-400">Earn per verified OTP delivery</p>
            </div>
          </div>

          <div className="p-4 bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 rounded-2xl shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-gold-400 flex items-center justify-center flex-shrink-0">
              <Bike size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-noir-100">Flexible Shifts</p>
              <p className="text-[11px] text-slate-500 dark:text-noir-400">Toggle On-Duty / Offline anytime</p>
            </div>
          </div>

          <div className="p-4 bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 rounded-2xl shadow-xs flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
              <ShieldCheck size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-noir-100">4-Digit OTP Protection</p>
              <p className="text-[11px] text-slate-500 dark:text-noir-400">Zero disputes on customer handover</p>
            </div>
          </div>
        </div>

        {/* Registration Card */}
        <div className="bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 rounded-3xl p-6 sm:p-8 shadow-sm">
          {errorMsg && (
            <div className="mb-6 p-3.5 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl flex items-center gap-2.5 text-xs text-red-700 dark:text-red-400">
              <AlertCircle size={16} className="flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* 1. Personal & Contact Details */}
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-noir-400 font-bold mb-3 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[10px] font-bold">1</span>
                Delivery Partner Profile
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-noir-300 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Ramesh Kumar"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-noir-950 border border-slate-200 dark:border-noir-800 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500 dark:focus:border-gold-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-noir-300 mb-1">
                    Mobile Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98100 12345"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-noir-950 border border-slate-200 dark:border-noir-800 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500 dark:focus:border-gold-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-noir-300 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="ramesh.courier@example.com"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-noir-950 border border-slate-200 dark:border-noir-800 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500 dark:focus:border-gold-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-noir-300 mb-1">
                    Fleet Portal Password *
                  </label>
                  <input
                    type="password"
                    required
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Create a secure password"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-noir-950 border border-slate-200 dark:border-noir-800 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500 dark:focus:border-gold-500"
                  />
                </div>
              </div>
            </div>

            {/* 2. City & Hub Assignment */}
            <div className="pt-4 border-t border-slate-100 dark:border-noir-800">
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-noir-400 font-bold mb-3 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[10px] font-bold">2</span>
                Operating City & Vault Hub
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-noir-300 mb-1">
                    Operating City *
                  </label>
                  <select
                    value={formData.city}
                    onChange={(e) => handleCityChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-noir-950 border border-slate-200 dark:border-noir-800 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
                  >
                    {Object.keys(hubsByCity).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-noir-300 mb-1">
                    Assigned Dispatch Hub *
                  </label>
                  <select
                    value={formData.hub}
                    onChange={(e) => setFormData({ ...formData, hub: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-noir-950 border border-slate-200 dark:border-noir-800 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
                  >
                    {(hubsByCity[formData.city] || []).map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* 3. Vehicle & License Verification */}
            <div className="pt-4 border-t border-slate-100 dark:border-noir-800">
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-noir-400 font-bold mb-3 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[10px] font-bold">3</span>
                Vehicle & Verification
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-noir-300 mb-1">
                    Vehicle Type *
                  </label>
                  <select
                    value={formData.vehicleType}
                    onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-noir-950 border border-slate-200 dark:border-noir-800 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
                  >
                    <option value="EV Scooter">⚡ Electric Scooter (Ather / Ola)</option>
                    <option value="Motorcycle">🏍️ Motorcycle</option>
                    <option value="Delivery Van">🚐 Air-Ride Van / Minivan</option>
                    <option value="Bicycle">🚲 Express Bicycle</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-noir-300 mb-1">
                    Vehicle Plate No. *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.vehicleNumber}
                    onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value })}
                    placeholder="DL-01-AB-1234"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-noir-950 border border-slate-200 dark:border-noir-800 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-noir-300 mb-1">
                    Driving License / ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.drivingLicense}
                    onChange={(e) => setFormData({ ...formData, drivingLicense: e.target.value })}
                    placeholder="DL-142022004819"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-noir-950 border border-slate-200 dark:border-noir-800 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            </div>

            {/* Submission CTA */}
            <div className="pt-4 border-t border-slate-100 dark:border-noir-800 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs text-slate-500 dark:text-noir-400">
                Already registered as courier?{' '}
                <Link to="/login?redirect=/courier" className="text-amber-600 dark:text-gold-400 font-bold hover:underline">
                  Sign in here &rarr;
                </Link>
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-8 py-3.5 bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-bold uppercase tracking-wider rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting ? 'Registering Fleet Partner...' : 'Complete Onboarding & Start Delivering'}
                <ArrowRight size={16} />
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
}
