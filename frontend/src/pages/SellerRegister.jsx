import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Store, ShieldCheck, CheckCircle2, DollarSign, TrendingUp, Package, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function SellerRegister() {
  const { user, updateUser, isSeller, isAdmin } = useAuth();
  const navigate = useNavigate();

  // Registration state for new users
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    businessName: '',
    description: '',
    logo: '',
    category: 'Electronics',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Upgrade state for already logged-in customer
  const [upgradeData, setUpgradeData] = useState({
    businessName: '',
    description: '',
    logo: '',
  });
  const [upgrading, setUpgrading] = useState(false);

  // Handle registration for brand new seller
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.password || !formData.businessName) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/auth/register-seller', formData);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      updateUser(data.user);
      toast.success('Seller application submitted. Your store will be available after admin approval.');
      navigate('/seller/register');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to register seller account');
    } finally {
      setLoading(false);
    }
  };

  // Handle upgrade for logged in customer
  const handleUpgrade = async (e) => {
    e.preventDefault();
    if (!upgradeData.businessName.trim()) {
      toast.error('Store name is required');
      return;
    }

    setUpgrading(true);
    try {
      await api.post('/merchants/register', upgradeData);
      toast.success('Seller application submitted. Your store will be available after admin approval.');
      const meRes = await api.get('/auth/me');
      updateUser(meRes.data);
      navigate('/seller/register');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create merchant store');
    } finally {
      setUpgrading(false);
    }
  };

  // If already a seller or admin, show helpful banner
  if (isSeller && user?.merchant?.status !== 'APPROVED') {
    const isSuspended = user?.merchant?.status === 'SUSPENDED';
    return (
      <div className="min-h-screen pt-32 pb-20 max-w-3xl mx-auto px-4 text-center">
        <div className="card p-10">
          <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-full flex items-center justify-center mx-auto mb-6">
            <Store size={32} />
          </div>
          <h1 className="font-display text-3xl text-noir-50 mb-3">
            {isSuspended ? 'Seller Account Suspended' : 'Seller Application Pending'}
          </h1>
          <p className="text-noir-400 text-sm mb-8 max-w-md mx-auto">
            {isSuspended
              ? 'Contact marketplace support if you believe this status is incorrect.'
              : 'An administrator must approve your store before you can publish products or upload product images.'}
          </p>
          <Link to="/" className="btn-secondary inline-flex items-center gap-2">Return to storefront</Link>
        </div>
      </div>
    );
  }

  if (isSeller) {
    return (
      <div className="min-h-screen pt-32 pb-20 max-w-3xl mx-auto px-4 text-center">
        <div className="card p-10">
          <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-full flex items-center justify-center mx-auto mb-6">
            <Store size={32} />
          </div>
          <h1 className="font-display text-3xl text-noir-50 mb-3">You're Already a Registered Seller</h1>
          <p className="text-noir-400 text-sm mb-8 max-w-md mx-auto">
            Your merchant storefront is active and ready to fulfill customer orders and list new SKUs.
          </p>
          <Link to="/seller" className="btn-primary inline-flex items-center gap-2">
            <span>Open Seller Portal</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="min-h-screen pt-32 pb-20 max-w-3xl mx-auto px-4 text-center">
        <div className="card p-10">
          <div className="w-16 h-16 bg-gold-500/10 border border-gold-500/30 text-gold-400 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShieldCheck size={32} />
          </div>
          <h1 className="font-display text-3xl text-noir-50 mb-3">Administrator Account</h1>
          <p className="text-noir-400 text-sm mb-8 max-w-md mx-auto">
            As a Super Admin, you manage all marketplace sellers, commission rates, and logistics in the Admin Console.
          </p>
          <Link to="/admin" className="btn-primary inline-flex items-center gap-2">
            <span>Go to Admin Console</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-28 pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Header Hero */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-mono uppercase tracking-widest mb-4">
            <Store size={14} /> Marketplace Merchant Program
          </div>
          <h1 className="font-display text-4xl sm:text-5xl text-noir-50 tracking-tight mb-4">
            Sell to Discerning Luxury Buyers Worldwide
          </h1>
          <p className="text-noir-400 text-base sm:text-lg leading-relaxed">
            Expand your brand with Amazon-grade logistics, real-time order tracking, and integrated inventory row locks.
          </p>
        </div>

        {/* Benefits Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {[
            {
              icon: DollarSign,
              title: 'Transparent 10% Fee',
              desc: 'No hidden setup charges. You keep 90% of your gross sales paid directly on fulfillment.',
            },
            {
              icon: Package,
              title: 'Integrated Courier Tracking',
              desc: 'Built-in support for DHL, FedEx, BlueDart, Delhivery, and direct delivery agent contacts.',
            },
            {
              icon: TrendingUp,
              title: 'Atomic Inventory Protection',
              desc: 'PostgreSQL row-level locking ensures your products never double-sell or oversell during traffic spikes.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card p-6 border-noir-800">
              <div className="w-10 h-10 bg-gold-500/10 border border-gold-500/30 text-gold-400 flex items-center justify-center mb-4">
                <Icon size={20} />
              </div>
              <h3 className="font-display text-lg text-noir-100 mb-2">{title}</h3>
              <p className="text-noir-500 text-xs leading-relaxed font-body">{desc}</p>
            </div>
          ))}
        </div>

        {/* Registration Card */}
        <div className="max-w-2xl mx-auto">
          {user ? (
            /* Logged in as customer: Upgrade flow */
            <div className="card p-8 sm:p-10 border-amber-500/30">
              <div className="flex items-center justify-between pb-6 mb-6 border-b border-noir-800">
                <div>
                  <h2 className="font-display text-2xl text-noir-50">Launch Your Merchant Store</h2>
                  <p className="text-xs font-mono text-noir-400 mt-1">
                    Upgrading account: <span className="text-gold-400 font-bold">{user.email}</span>
                  </p>
                </div>
                <div className="w-10 h-10 bg-amber-500/10 text-amber-400 rounded-full flex items-center justify-center">
                  <Store size={20} />
                </div>
              </div>

              <form onSubmit={handleUpgrade} className="space-y-5">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                    Store / Brand Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Atelier Noir Studio"
                    value={upgradeData.businessName}
                    onChange={(e) => setUpgradeData({ ...upgradeData, businessName: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                    Brand Description
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Share your brand story, craftsmanship, and product specialization..."
                    value={upgradeData.description}
                    onChange={(e) => setUpgradeData({ ...upgradeData, description: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                    Storefront Logo URL
                  </label>
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/photo-..."
                    value={upgradeData.logo}
                    onChange={(e) => setUpgradeData({ ...upgradeData, logo: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div className="p-4 bg-noir-950 border border-noir-800 text-xs text-noir-400 space-y-2">
                  <div className="flex items-center gap-2 text-noir-300 font-mono">
                    <CheckCircle2 size={14} className="text-green-400" /> Standard 10% marketplace commission applies
                  </div>
                  <div className="flex items-center gap-2 text-noir-300 font-mono">
                    <CheckCircle2 size={14} className="text-green-400" /> Instant activation — start listing products right away
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={upgrading}
                  className="btn-primary w-full py-3.5 font-bold uppercase tracking-wider text-sm mt-2 disabled:opacity-50"
                >
                  {upgrading ? 'Creating Store...' : 'Launch Merchant Store'}
                </button>
              </form>
            </div>
          ) : (
            /* New user registration flow */
            <div className="card p-8 sm:p-10 border-amber-500/30">
              <div className="pb-6 mb-6 border-b border-noir-800">
                <h2 className="font-display text-2xl text-noir-50">Create Seller Account</h2>
                <p className="text-xs text-noir-400 mt-1 font-body">
                  Register as an authorized brand partner to begin selling on LUXE.
                </p>
              </div>

              <form onSubmit={handleRegister} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                      Representative Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sophia Loren"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                      Store / Brand Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Apex Audio & Tech"
                      value={formData.businessName}
                      onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                      Business Email *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="seller@yourbrand.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                      Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="input-field pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-noir-500 hover:text-gold-400"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                    Brand Description
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Tell our customers about your products, design values, and warranty standards..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                    Logo Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/..."
                    value={formData.logo}
                    onChange={(e) => setFormData({ ...formData, logo: e.target.value })}
                    className="input-field"
                  />
                </div>

                <div className="p-4 bg-noir-950 border border-noir-800 text-xs text-noir-400 space-y-2">
                  <div className="flex items-center gap-2 text-noir-300 font-mono">
                    <CheckCircle2 size={14} className="text-green-400" /> 10% standard marketplace commission
                  </div>
                  <div className="flex items-center gap-2 text-noir-300 font-mono">
                    <CheckCircle2 size={14} className="text-green-400" /> Instant access to Seller Portal upon registration
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full py-3.5 font-bold uppercase tracking-wider text-sm mt-2 disabled:opacity-50"
                >
                  {loading ? 'Creating Seller Account...' : 'Complete Registration & Open Store'}
                </button>
              </form>

              <div className="mt-8 pt-6 border-t border-noir-800 text-center">
                <p className="text-xs text-noir-500 font-body">
                  Already have a seller account?{' '}
                  <Link to="/login?redirect=/seller" className="text-gold-400 hover:text-gold-300 font-medium">
                    Sign in to Seller Central
                  </Link>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
