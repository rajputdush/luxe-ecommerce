import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const perks = ['Free shipping on your first order', 'Early access to new products', 'Exclusive member discounts', 'Easy order tracking'];

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) { toast.error('Passwords do not match'); return; }
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      toast.success('Account created! Welcome to LUXE.');
      navigate(redirect);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left decorative panel */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-noir-900 flex-col justify-between p-12 overflow-hidden">
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'linear-gradient(rgba(212,160,23,1) 1px, transparent 1px), linear-gradient(90deg, rgba(212,160,23,1) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
        <div className="absolute top-0 right-0 w-80 h-80 bg-gold-500/10 rounded-full blur-3xl" />

        <Link to="/" className="flex items-center gap-2 relative z-10">
          <div className="w-8 h-8 bg-gold-500 flex items-center justify-center">
            <span className="font-display font-bold text-noir-950 text-sm">L</span>
          </div>
          <span className="font-display text-xl text-noir-50 tracking-widest uppercase">LUXE</span>
        </Link>

        <div className="relative z-10">
          <p className="text-xs font-mono tracking-widest uppercase text-gold-500 mb-4">Member Benefits</p>
          <h2 className="font-display text-3xl text-noir-200 mb-8">Join thousands of satisfied customers</h2>
          <ul className="space-y-4">
            {perks.map((perk) => (
              <li key={perk} className="flex items-center gap-3">
                <CheckCircle size={16} className="text-gold-500 flex-shrink-0" />
                <span className="text-noir-400 text-sm">{perk}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-noir-600 text-xs font-mono relative z-10">No spam, ever. Unsubscribe anytime.</p>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-10">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gold-500 flex items-center justify-center">
                <span className="font-display font-bold text-noir-950 text-sm">L</span>
              </div>
              <span className="font-display text-xl text-noir-50 tracking-widest uppercase">LUXE</span>
            </Link>
          </div>

          <div className="mb-8">
            <p className="text-xs font-mono tracking-widest uppercase text-gold-500 mb-2">Get started</p>
            <h1 className="font-display text-4xl text-noir-50">Create Account</h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-mono uppercase tracking-widest text-noir-500 mb-2">Full Name</label>
              <input type="text" placeholder="John Doe" value={form.name} onChange={update('name')} required className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-widest text-noir-500 mb-2">Email</label>
              <input type="email" placeholder="your@email.com" value={form.email} onChange={update('email')} required className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-widest text-noir-500 mb-2">Password</label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} placeholder="Min. 6 characters" value={form.password} onChange={update('password')} required className="input-field pr-12" />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-4 top-1/2 -translate-y-1/2 text-noir-500 hover:text-gold-400 transition-colors">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-widest text-noir-500 mb-2">Confirm Password</label>
              <input type="password" placeholder="Repeat password" value={form.confirm} onChange={update('confirm')} required className="input-field" />
              {form.confirm && form.password !== form.confirm && (
                <p className="text-xs text-red-400 mt-1 font-mono">Passwords don't match</p>
              )}
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 mt-2">
              {loading ? <><div className="w-4 h-4 border-2 border-noir-700 border-t-noir-950 rounded-full animate-spin" /> Creating account...</> : 'Create Account'}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-noir-800 text-center">
            <p className="text-noir-500 text-sm">
              Already have an account?{' '}
              <Link to={`/login?redirect=${redirect}`} className="text-gold-400 hover:text-gold-300 transition-colors font-medium">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
