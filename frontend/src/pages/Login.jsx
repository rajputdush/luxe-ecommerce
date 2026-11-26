import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const loggedUser = await login(email, password);
      toast.success('Welcome back!');
      if (redirect && redirect !== '/') {
        navigate(redirect);
      } else if (loggedUser?.role === 'ADMIN') {
        navigate('/admin');
      } else if (loggedUser?.role === 'SELLER') {
        navigate('/seller');
      } else {
        navigate('/');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel — decorative */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-noir-900 flex-col justify-between p-12 overflow-hidden">
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'linear-gradient(rgba(212,160,23,1) 1px, transparent 1px), linear-gradient(90deg, rgba(212,160,23,1) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-gold-500/10 rounded-full blur-3xl" />

        <Link to="/" className="flex items-center gap-2 relative z-10">
          <div className="w-8 h-8 bg-gold-500 flex items-center justify-center">
            <span className="font-display font-bold text-noir-950 text-sm">L</span>
          </div>
          <span className="font-display text-xl text-noir-50 tracking-widest uppercase">LUXE</span>
        </Link>

        <div className="relative z-10">
          <blockquote className="font-display text-3xl text-noir-200 leading-snug italic mb-6">
            "Quality is never an accident. It is always the result of intelligent effort."
          </blockquote>
          <p className="text-noir-500 text-sm font-mono">— John Ruskin</p>
        </div>

        <div className="relative z-10 flex gap-8">
          {[['10K+', 'Products'], ['50K+', 'Customers'], ['4.9', 'Rating']].map(([v, l]) => (
            <div key={l}>
              <p className="text-2xl font-display text-gold-400">{v}</p>
              <p className="text-xs text-noir-500 font-mono uppercase tracking-widest">{l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel — form */}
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
            <p className="text-xs font-mono tracking-widest uppercase text-gold-500 mb-2">Welcome back</p>
            <h1 className="font-display text-4xl text-noir-50">Sign In</h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-mono uppercase tracking-widest text-noir-500 mb-2">Email</label>
              <input
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-widest text-noir-500 mb-2">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="input-field pr-12"
                />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-4 top-1/2 -translate-y-1/2 text-noir-500 hover:text-gold-400 transition-colors">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 mt-2">
              {loading ? <><div className="w-4 h-4 border-2 border-noir-700 border-t-noir-950 rounded-full animate-spin" /> Signing in...</> : 'Sign In'}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-noir-800 text-center">
            <p className="text-noir-500 text-sm">
              Don't have an account?{' '}
              <Link to={`/register?redirect=${redirect}`} className="text-gold-400 hover:text-gold-300 transition-colors font-medium">
                Create one
              </Link>
            </p>
          </div>

          {/* Demo credentials with 1-click autofill */}
          <div className="mt-6 p-4 bg-noir-900 border border-noir-800">
            <p className="text-xs font-mono text-noir-400 mb-2 uppercase tracking-widest flex items-center justify-between">
              <span>Demo Accounts</span>
              <span className="text-[10px] text-gold-500">1-Click Fill</span>
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail('admin@luxe.com');
                  setPassword('admin123');
                }}
                className="px-2 py-2 bg-noir-800/80 hover:bg-gold-500/20 border border-noir-700 hover:border-gold-500/50 text-left transition-colors group"
              >
                <div className="text-xs font-bold text-gold-400 font-mono">Admin</div>
                <div className="text-[10px] text-noir-400 font-mono truncate">admin@luxe.com</div>
                <div className="text-[9px] text-noir-500 font-mono">admin123</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEmail('apex@sellers.luxe.com');
                  setPassword('password123');
                }}
                className="px-2 py-2 bg-noir-800/80 hover:bg-amber-500/20 border border-noir-700 hover:border-amber-500/50 text-left transition-colors group"
              >
                <div className="text-xs font-bold text-amber-400 font-mono">Seller</div>
                <div className="text-[10px] text-noir-400 font-mono truncate">apex@sellers...</div>
                <div className="text-[9px] text-noir-500 font-mono">password123</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEmail('alex@example.com');
                  setPassword('password123');
                }}
                className="px-2 py-2 bg-noir-800/80 hover:bg-noir-700 border border-noir-700 hover:border-noir-500 text-left transition-colors group"
              >
                <div className="text-xs font-bold text-noir-200 font-mono">Customer</div>
                <div className="text-[10px] text-noir-400 font-mono truncate">alex@example...</div>
                <div className="text-[9px] text-noir-500 font-mono">password123</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
