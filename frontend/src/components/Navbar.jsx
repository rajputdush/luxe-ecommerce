import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBag, Search, User, Menu, X, ChevronDown, LogOut, Package } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handler = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => { setMenuOpen(false); setUserMenuOpen(false); }, [location]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) { navigate(`/products?search=${encodeURIComponent(searchQuery)}`); setSearchOpen(false); setSearchQuery(''); }
  };

  const categories = ['Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports', 'Beauty'];

  return (
    <>
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? 'bg-noir-950/95 backdrop-blur-md border-b border-noir-800' : 'bg-transparent'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16 md:h-20">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 bg-gold-500 flex items-center justify-center">
                <span className="font-display font-bold text-noir-950 text-sm">L</span>
              </div>
              <span className="font-display text-xl text-noir-50 tracking-widest uppercase">LUXE</span>
            </Link>

            {/* Desktop Nav */}
            <div className="hidden md:flex items-center gap-8">
              {categories.slice(0, 4).map((cat) => (
                <Link key={cat} to={`/products?category=${cat}`} className="text-noir-400 hover:text-gold-400 text-sm font-medium transition-colors tracking-wide">
                  {cat}
                </Link>
              ))}
              <Link to="/products" className="text-noir-400 hover:text-gold-400 text-sm font-medium transition-colors tracking-wide">
                All Products
              </Link>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-4">
              <button onClick={() => setSearchOpen(true)} className="text-noir-400 hover:text-gold-400 transition-colors">
                <Search size={18} />
              </button>

              <Link to="/cart" className="relative text-noir-400 hover:text-gold-400 transition-colors">
                <ShoppingBag size={18} />
                {itemCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-gold-500 text-noir-950 text-xs font-bold w-4 h-4 flex items-center justify-center rounded-full">
                    {itemCount > 9 ? '9+' : itemCount}
                  </span>
                )}
              </Link>

              {user ? (
                <div className="relative">
                  <button onClick={() => setUserMenuOpen(!userMenuOpen)} className="flex items-center gap-2 text-noir-400 hover:text-gold-400 transition-colors">
                    <div className="w-7 h-7 bg-noir-800 border border-noir-700 flex items-center justify-center text-xs font-semibold text-gold-400">
                      {user.name[0].toUpperCase()}
                    </div>
                    <ChevronDown size={14} className={`transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {userMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-48 bg-noir-900 border border-noir-700 shadow-2xl z-50">
                      <div className="px-4 py-3 border-b border-noir-800">
                        <p className="text-xs text-noir-500 font-mono">Signed in as</p>
                        <p className="text-sm text-noir-200 truncate">{user.email}</p>
                      </div>
                      <Link to="/orders" className="flex items-center gap-3 px-4 py-3 text-sm text-noir-300 hover:text-gold-400 hover:bg-noir-800 transition-colors">
                        <Package size={14} /> My Orders
                      </Link>
                      <Link to="/profile" className="flex items-center gap-3 px-4 py-3 text-sm text-noir-300 hover:text-gold-400 hover:bg-noir-800 transition-colors">
                        <User size={14} /> Profile
                      </Link>
                      {user.role === 'admin' && (
                        <Link to="/admin" className="flex items-center gap-3 px-4 py-3 text-sm text-gold-500 hover:bg-noir-800 transition-colors border-t border-noir-800">
                          Admin Panel
                        </Link>
                      )}
                      <button onClick={logout} className="flex items-center gap-3 px-4 py-3 text-sm text-noir-400 hover:text-red-400 hover:bg-noir-800 transition-colors w-full border-t border-noir-800">
                        <LogOut size={14} /> Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link to="/login" className="btn-primary text-sm py-2 px-4">Sign In</Link>
              )}

              <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden text-noir-400 hover:text-gold-400 transition-colors">
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {menuOpen && (
          <div className="md:hidden bg-noir-950 border-t border-noir-800">
            {categories.map((cat) => (
              <Link key={cat} to={`/products?category=${cat}`} className="block px-6 py-3 text-sm text-noir-400 hover:text-gold-400 border-b border-noir-900 transition-colors">
                {cat}
              </Link>
            ))}
          </div>
        )}
      </nav>

      {/* Search Overlay */}
      {searchOpen && (
        <div className="fixed inset-0 z-[100] bg-noir-950/95 backdrop-blur-md flex items-start justify-center pt-32 px-4">
          <button onClick={() => setSearchOpen(false)} className="absolute top-6 right-6 text-noir-400 hover:text-gold-400">
            <X size={24} />
          </button>
          <form onSubmit={handleSearch} className="w-full max-w-2xl">
            <p className="text-center text-noir-500 text-sm font-mono mb-6 tracking-widest uppercase">Search Products</p>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-noir-500" size={20} />
              <input
                autoFocus
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for products..."
                className="input-field pl-12 text-lg border-noir-600"
              />
            </div>
          </form>
        </div>
      )}
    </>
  );
}
