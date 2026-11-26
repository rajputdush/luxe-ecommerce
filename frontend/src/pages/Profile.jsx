import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  User,
  Mail,
  MapPin,
  Save,
  Crown,
  Award,
  Zap,
  ShieldCheck,
  CheckCircle2,
  Wallet,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Gift,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function Profile() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get('tab');
  const [activeTab, setActiveTabState] = useState(() => {
    return urlTab && ['info', 'vip', 'wallet'].includes(urlTab) ? urlTab : 'vip';
  });

  const setActiveTab = (tabId) => {
    setActiveTabState(tabId);
    setSearchParams({ tab: tabId });
  };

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

  // VIP Tier State
  const [vipData, setVipData] = useState(null);
  const [loadingVip, setLoadingVip] = useState(true);

  // Wallet State
  const [walletBalance, setWalletBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);

  const fetchVipAndWallet = async () => {
    setLoadingVip(true);
    try {
      const [vRes, wRes] = await Promise.all([
        api.get('/wallet/vip-tier').catch(() => ({ data: null })),
        api.get('/wallet/balance').catch(() => ({ data: { balance: 0, transactions: [] } })),
      ]);
      if (vRes.data) setVipData(vRes.data);
      if (wRes.data) {
        setWalletBalance(wRes.data.balance || 0);
        setTransactions(wRes.data.transactions || []);
      }
    } catch (err) {
      console.warn('VIP data load warning:', err.message);
    } finally {
      setLoadingVip(false);
    }
  };

  useEffect(() => {
    fetchVipAndWallet();
  }, []);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const updateAddr = (field) => (e) =>
    setForm({ ...form, address: { ...form.address, [field]: e.target.value } });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/profile', form);
      toast.success('Profile updated successfully!');
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen pt-24 pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {/* Page Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono tracking-widest uppercase text-gold-500 mb-1">
              Account &amp; Privileges
            </p>
            <h1 className="section-title">Collector Profile</h1>
          </div>
          <Link
            to="/orders"
            className="text-xs font-mono uppercase tracking-wider text-noir-400 hover:text-gold-400 flex items-center gap-1.5 transition-colors self-start sm:self-auto"
          >
            <span>View Order Ledger</span>
            <ChevronRight size={13} />
          </Link>
        </div>

        {/* Member Identity Banner */}
        <div className="card p-6 mb-8 flex flex-col sm:flex-row items-center sm:items-start gap-6 bg-noir-900/80 border-noir-800">
          <div className="relative">
            <div className="w-18 h-18 sm:w-20 sm:h-20 bg-noir-800 border-2 border-gold-500/40 rounded-xl overflow-hidden flex items-center justify-center text-3xl font-display font-bold text-gold-400 shadow-lg">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                user?.name?.[0]?.toUpperCase() || 'L'
              )}
            </div>
            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-gold-500 flex items-center justify-center text-noir-950 shadow">
              <Crown size={12} className="fill-noir-950" />
            </div>
          </div>

          <div className="text-center sm:text-left flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
              <h2 className="text-xl font-bold text-noir-100 font-serif">{user?.name || 'Alexander Wright'}</h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold uppercase tracking-wider text-gold-300 bg-gold-500/10 border border-gold-500/30 px-2.5 py-0.5 rounded-full w-fit mx-auto sm:mx-0">
                <Crown size={11} className="text-gold-400" />
                {vipData?.tierName || 'Silver Sovereign'}
              </span>
            </div>
            <p className="text-sm text-noir-400 font-mono mb-2">{user?.email}</p>
            <div className="flex items-center justify-center sm:justify-start gap-4 text-xs font-mono text-noir-400">
              <span>
                Wallet Balance: <strong className="text-gold-400">₹{walletBalance.toFixed(2)}</strong>
              </span>
              <span>•</span>
              <span>
                Verified Spend: <strong className="text-white">₹{vipData?.lifetimeSpend?.toFixed(2) || '0.00'}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 border-b border-noir-800 mb-8 overflow-x-auto">
          {[
            { id: 'vip', label: `VIP Loyalty Vault (${vipData?.tierName || 'Sovereign'})`, icon: Crown },
            { id: 'wallet', label: `Store Credit Wallet (₹${walletBalance.toFixed(2)})`, icon: Wallet },
            { id: 'info', label: 'Personal & Shipping Info', icon: User },
          ].map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 px-5 py-3 text-xs font-mono uppercase tracking-wider transition-colors whitespace-nowrap border-b-2 ${
                  isActive
                    ? 'border-gold-500 text-gold-400 font-bold'
                    : 'border-transparent text-noir-400 hover:text-noir-200'
                }`}
              >
                <Icon size={14} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: VIP LOYALTY REWARDS VAULT */}
        {activeTab === 'vip' && (
          <div className="space-y-8">
            {/* Metallic Luxury VIP Sovereign Card */}
            <div className="relative overflow-hidden rounded-2xl p-7 sm:p-10 border border-gold-500/40 shadow-2xl bg-gradient-to-br from-noir-950 via-noir-900 to-amber-950/40">
              {/* Background watermark */}
              <div className="absolute -right-8 -bottom-10 text-gold-500/5 font-display text-[160px] font-bold select-none pointer-events-none">
                LUXE
              </div>

              <div className="relative z-10 flex flex-col justify-between min-h-[220px]">
                {/* Header Row */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gold-500 flex items-center justify-center text-noir-950 font-bold text-lg shadow-md font-display">
                      L
                    </div>
                    <div>
                      <span className="font-display text-sm tracking-[0.25em] uppercase text-white font-bold block">
                        LUXE PRIME
                      </span>
                      <span className="text-[10px] font-mono tracking-widest text-gold-400/80 uppercase">
                        ROYAL COLLECTOR CIRCLE
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gold-500/15 border border-gold-500/40 text-gold-300 font-mono text-xs font-bold shadow-sm">
                    <Crown size={14} className="text-gold-400 fill-gold-400/30" />
                    <span>{vipData?.tierName || 'Silver Sovereign'}</span>
                  </div>
                </div>

                {/* Card Middle: Gold Chip & Cashback Privilege */}
                <div className="my-6 flex items-center justify-between">
                  {/* Smart Chip SVG visual */}
                  <div className="w-12 h-9 rounded bg-gradient-to-tr from-amber-300 to-amber-500 p-1 shadow-inner flex flex-col justify-between opacity-95">
                    <div className="w-full h-0.5 bg-amber-800/40 rounded-full" />
                    <div className="flex justify-between">
                      <div className="w-2.5 h-3 border border-amber-800/40 rounded-sm" />
                      <div className="w-2.5 h-3 border border-amber-800/40 rounded-sm" />
                    </div>
                    <div className="w-full h-0.5 bg-amber-800/40 rounded-full" />
                  </div>

                  <div className="text-right font-mono text-xs text-noir-400 tracking-wider">
                    <p className="text-[10px] text-noir-500 uppercase">Cashback Privilege</p>
                    <p className="text-sm font-bold text-gold-400">
                      {vipData?.cashbackPercent || 2}% Auto Store Credit
                    </p>
                  </div>
                </div>

                {/* Card Bottom: Member Name & Serial */}
                <div className="flex items-end justify-between border-t border-noir-800/80 pt-4">
                  <div>
                    <p className="text-[10px] font-mono uppercase tracking-widest text-noir-500">
                      Cardholder Name
                    </p>
                    <p className="font-serif font-bold text-noir-100 text-base tracking-wide uppercase mt-0.5">
                      {user?.name || 'Alexander Wright'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-mono uppercase tracking-widest text-noir-500">
                      Vault ID
                    </p>
                    <p className="font-mono text-xs text-noir-300 tracking-widest">
                      LX-VIP-{(user?.id || '8841').slice(-6).toUpperCase()}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Tier Progression Gauge */}
            <div className="card p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-mono uppercase tracking-widest text-noir-300 font-bold flex items-center gap-2">
                    <Zap size={14} className="text-gold-400" />
                    <span>Tier Progression &amp; Spend Velocity</span>
                  </h3>
                  <p className="text-xs text-noir-500 mt-0.5">
                    Lifetime verified spend across luxury acquisitions:{' '}
                    <strong className="text-gold-400">
                      ₹{vipData?.lifetimeSpend?.toFixed(2) || '0.00'}
                    </strong>
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-gold-400">
                    {vipData?.tierKey === 'BLACK_ONYX'
                      ? 'Maximum Sovereign Status'
                      : `₹${vipData?.amountToNextTier?.toFixed(2) || '0.00'} to ${vipData?.nextTierName}`}
                  </span>
                </div>
              </div>

              {/* Progress Track */}
              <div className="space-y-1.5">
                <div className="w-full h-3 bg-noir-950 rounded-full overflow-hidden p-0.5 border border-noir-800">
                  <div
                    className="h-full bg-gradient-to-r from-amber-600 via-gold-500 to-amber-300 rounded-full transition-all duration-1000 shadow-md shadow-gold-500/20"
                    style={{ width: `${vipData?.progressPercent || 0}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-noir-500">
                  <span>Silver Sovereign (₹0)</span>
                  <span>Gold Privilège (₹2,500)</span>
                  <span>Black Onyx (₹10,000+)</span>
                </div>
              </div>
            </div>

            {/* Unlocked Collector Privileges */}
            <div className="card p-6 space-y-4">
              <h3 className="text-xs font-mono uppercase tracking-widest text-noir-300 font-bold flex items-center gap-2 pb-3 border-b border-noir-800">
                <Award size={14} className="text-gold-400" />
                <span>Active VIP Tier Privileges</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(vipData?.perks || []).map((p, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded border transition-all ${
                      p.active
                        ? 'border-gold-500/30 bg-gold-500/5 text-noir-100'
                        : 'border-noir-800/60 bg-noir-950/40 text-noir-500 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      {p.active ? (
                        <CheckCircle2 size={15} className="text-gold-400 shrink-0" />
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full border border-noir-700 shrink-0" />
                      )}
                      <h4 className="font-mono text-xs font-bold uppercase tracking-wide">
                        {p.title}
                      </h4>
                    </div>
                    <p className="text-xs text-noir-400 font-sans leading-relaxed pl-5">
                      {p.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: STORE CREDIT WALLET */}
        {activeTab === 'wallet' && (
          <div className="space-y-6">
            <div className="card p-6 sm:p-8 bg-noir-900 border-gold-500/30 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-gold-500/15 border border-gold-500/40 flex items-center justify-center text-gold-400">
                  <Wallet size={26} />
                </div>
                <div>
                  <p className="text-xs font-mono uppercase tracking-widest text-noir-400">
                    Available LUXE Store Credit
                  </p>
                  <p className="text-3xl font-display font-bold text-gold-400 mt-1">
                    ${walletBalance.toFixed(2)}
                  </p>
                </div>
              </div>
              <div className="text-xs font-mono text-noir-400 max-w-xs text-center sm:text-right">
                Store credit is automatically applicable at checkout and combines with active promo coupons.
              </div>
            </div>

            {/* Transactions Ledger */}
            <div className="card p-6 space-y-4">
              <h3 className="text-xs font-mono uppercase tracking-widest text-noir-300 font-bold pb-3 border-b border-noir-800 flex items-center gap-2">
                <Sparkles size={14} className="text-gold-400" />
                <span>Recent Wallet Transactions &amp; VIP Cashback</span>
              </h3>

              {transactions.length === 0 ? (
                <p className="text-xs font-mono text-noir-500 py-6 text-center">
                  No transaction history recorded yet. VIP cashback will appear here upon order delivery.
                </p>
              ) : (
                <div className="space-y-3">
                  {transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="p-3.5 bg-noir-950/60 border border-noir-800 rounded flex items-center justify-between text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-mono text-white font-semibold">{tx.description}</p>
                        <p className="text-[10px] font-mono text-noir-500">
                          {new Date(tx.createdAt).toLocaleDateString()} • Type: {tx.type}
                        </p>
                      </div>
                      <span
                        className={`font-mono font-bold text-sm ${
                          tx.amount > 0 ? 'text-emerald-400' : 'text-noir-300'
                        }`}
                      >
                        {tx.amount > 0 ? `+₹${tx.amount.toFixed(2)}` : `-₹${Math.abs(tx.amount).toFixed(2)}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: PERSONAL & SHIPPING INFORMATION */}
        {activeTab === 'info' && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="card p-6 space-y-5">
              <div className="flex items-center gap-2 mb-1">
                <User size={14} className="text-noir-500" />
                <h2 className="text-xs font-mono uppercase tracking-widest text-noir-400">
                  Personal Information
                </h2>
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-noir-500 mb-2">
                  Full Name
                </label>
                <input value={form.name} onChange={update('name')} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-widest text-noir-500 mb-2">
                  Email
                </label>
                <input
                  value={user?.email}
                  disabled
                  className="input-field opacity-50 cursor-not-allowed"
                />
                <p className="text-xs text-noir-600 mt-1">Email cannot be changed</p>
              </div>
            </div>

            <div className="card p-6 space-y-5">
              <div className="flex items-center gap-2 mb-1">
                <MapPin size={14} className="text-noir-500" />
                <h2 className="text-xs font-mono uppercase tracking-widest text-noir-400">
                  Primary Shipping Address
                </h2>
              </div>
              <input
                placeholder="Street address"
                value={form.address.street}
                onChange={updateAddr('street')}
                className="input-field"
              />
              <div className="grid grid-cols-2 gap-4">
                <input
                  placeholder="City"
                  value={form.address.city}
                  onChange={updateAddr('city')}
                  className="input-field"
                />
                <input
                  placeholder="State"
                  value={form.address.state}
                  onChange={updateAddr('state')}
                  className="input-field"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <input
                  placeholder="ZIP Code"
                  value={form.address.zipCode}
                  onChange={updateAddr('zipCode')}
                  className="input-field"
                />
                <input
                  placeholder="Country"
                  value={form.address.country}
                  onChange={updateAddr('country')}
                  className="input-field"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="btn-primary w-full flex items-center justify-center gap-2 font-mono uppercase text-xs font-bold py-3.5"
            >
              {saving ? (
                'Saving...'
              ) : (
                <>
                  <Save size={16} /> Save Profile Changes
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
