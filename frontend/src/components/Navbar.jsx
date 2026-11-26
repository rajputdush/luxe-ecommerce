import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBag, Search, User, Menu, X, ChevronDown, LogOut, Package, Store, ShieldCheck, Wallet, Heart, Sparkles, Sun, Moon, Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useTheme } from '../context/ThemeContext';
import WalletModal from './WalletModal';
import NotificationDropdown from './NotificationDropdown';
import FlashSaleBanner from './FlashSaleBanner';
import ConciergeDrawer from './ConciergeDrawer';
import api from '../utils/api';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const userMenuRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const { user, logout, isAdmin, isSeller, isCourier } = useAuth();
  const { itemCount } = useCart();
  const { wishlistCount } = useWishlist();
  const { theme, toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (user) {
      api.get('/wallet/balance')
        .then((res) => setWalletBalance(res.data.balance || 0))
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    const handler = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setUserMenuOpen(false);
  }, [location]);

  // Close user dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    if (userMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [userMenuOpen]);

  // Close menus on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setUserMenuOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) { navigate(`/products?search=${encodeURIComponent(searchQuery)}`); setSearchOpen(false); setSearchQuery(''); }
  };

  const categories = ['Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports', 'Beauty'];

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50">
        <FlashSaleBanner />
        <nav className={`transition-all duration-300 bg-[#131921] dark:bg-noir-950/95 border-b border-[#232f3e] dark:border-noir-800 shadow-md ${isScrolled ? 'backdrop-blur-md shadow-lg' : ''}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16 md:h-20">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 bg-amber-500 dark:bg-gold-500 flex items-center justify-center group-hover:bg-amber-400 transition-colors shadow-sm rounded-sm">
                <span className="font-display font-bold text-slate-950 dark:text-noir-950 text-sm">L</span>
              </div>
              <div className="flex flex-col">
                <span className="font-display text-lg text-white tracking-[0.2em] uppercase leading-none group-hover:text-amber-400 transition-colors font-bold">
                  LUXE
                </span>
                <span className="text-[9px] font-mono tracking-[0.25em] text-amber-400 dark:text-gold-400 uppercase mt-1 leading-none font-medium">
                  LUXE PRIME
                </span>
              </div>
            </Link>

            {/* Desktop Nav */}
            <div className="hidden md:flex items-center gap-4 lg:gap-6 xl:gap-8 flex-shrink-0">
              {categories.slice(0, 4).map((cat) => (
                <Link key={cat} to={`/products?category=${cat}`} className="text-slate-200 hover:text-amber-400 dark:text-noir-300 dark:hover:text-gold-400 text-sm font-medium transition-colors tracking-wide whitespace-nowrap">
                  {cat}
                </Link>
              ))}
              <Link to="/products" className="text-slate-200 hover:text-amber-400 dark:text-noir-300 dark:hover:text-gold-400 text-sm font-medium transition-colors tracking-wide whitespace-nowrap">
                All Products
              </Link>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-4">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="hidden sm:flex items-center gap-1.5 text-xs font-mono uppercase bg-gold-500/15 text-gold-400 border border-gold-500/30 px-3 py-1.5 hover:bg-gold-500 hover:text-noir-950 transition-colors"
                >
                  <ShieldCheck size={14} /> Admin Console
                </Link>
              )}
              {isSeller && !isAdmin && (
                <Link
                  to="/seller"
                  className="hidden sm:flex items-center gap-1.5 text-xs font-mono uppercase bg-amber-500/15 text-amber-400 border border-amber-500/30 px-3 py-1.5 hover:bg-amber-500 hover:text-noir-950 transition-colors"
                >
                  <Store size={14} /> Seller Portal
                </Link>
              )}
              {(isCourier || isAdmin) && (
                <Link
                  to="/courier"
                  className="hidden xl:flex items-center gap-1.5 text-xs font-mono uppercase bg-amber-500/15 text-amber-400 border border-amber-500/30 px-2.5 py-1.5 hover:bg-amber-500 hover:text-noir-950 transition-colors rounded"
                  title="Delivery Courier Fleet Terminal"
                >
                  <Truck size={14} /> Courier
                </Link>
              )}

              {/* LUXE Private Concierge Button */}
              <button
                type="button"
                onClick={() => setConciergeOpen(true)}
                className="hidden lg:flex items-center gap-1.5 text-xs font-mono uppercase bg-white/10 hover:bg-white/20 text-amber-300 border border-amber-400/40 px-3 py-1.5 rounded transition-all shadow-sm"
                title="LUXE Private Concierge • Bespoke Occasion Styling"
              >
                <Sparkles size={13} className="text-amber-400 animate-pulse" />
                <span>Concierge</span>
              </button>

              {/* Theme Toggle (Flipkart / Amazon White <-> Noir Dark) */}
              <button
                type="button"
                onClick={toggleTheme}
                className="p-1.5 text-slate-200 hover:text-amber-400 hover:bg-white/10 dark:hover:bg-noir-800/60 rounded-full transition-all flex items-center gap-1"
                title={isDark ? 'Switch to Amazon/Flipkart White Theme' : 'Switch to Noir Dark Theme'}
                aria-label="Toggle Theme"
              >
                {isDark ? (
                  <Sun size={17} className="text-amber-400 hover:rotate-45 transition-transform" />
                ) : (
                  <Moon size={17} className="text-slate-200 hover:rotate-[-20deg] transition-transform" />
                )}
                <span className="hidden xl:inline text-[10px] font-mono uppercase tracking-wider font-semibold text-slate-300">
                  {isDark ? 'Dark' : 'Light'}
                </span>
              </button>

              <button onClick={() => setSearchOpen(true)} className="text-slate-200 hover:text-amber-400 transition-colors" title="Search">
                <Search size={18} />
              </button>

              <Link to="/wishlist" className="relative text-slate-200 hover:text-amber-400 transition-colors" title="My Luxury Wishlist">
                <Heart size={18} className={wishlistCount > 0 ? 'text-red-400 fill-red-400' : ''} />
                {wishlistCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-bold w-4 h-4 flex items-center justify-center rounded-full font-mono shadow-sm">
                    {wishlistCount > 9 ? '9+' : wishlistCount}
                  </span>
                )}
              </Link>

              <Link to="/cart" className="relative text-slate-200 hover:text-amber-400 transition-colors">
                <ShoppingBag size={18} />
                {itemCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-amber-500 text-slate-950 text-xs font-bold w-4 h-4 flex items-center justify-center rounded-full">
                    {itemCount > 9 ? '9+' : itemCount}
                  </span>
                )}
              </Link>

              {user ? (
                <>
                  {/* Notifications Bell */}
                  <NotificationDropdown />

                  {/* Wallet Balance Chip */}
                  <button
                    onClick={() => setWalletModalOpen(true)}
                    className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-noir-900 border border-noir-700 hover:border-gold-500/60 rounded text-xs font-mono text-gold-400 transition-colors"
                    title="LUXE Store Credit Wallet"
                  >
                    <Wallet size={13} className="text-gold-400" />
                    <span>₹{walletBalance.toFixed(2)}</span>
                  </button>

                  <div className="relative" ref={userMenuRef}>
                    <button
                      onClick={() => setUserMenuOpen((prev) => !prev)}
                      className="flex items-center gap-2 text-noir-400 hover:text-gold-400 transition-colors p-1 rounded"
                      aria-expanded={userMenuOpen}
                      aria-haspopup="true"
                    >
                      <div className="w-7 h-7 bg-noir-800 border border-noir-700 flex items-center justify-center text-xs font-semibold text-gold-400">
                        {user.name[0].toUpperCase()}
                      </div>
                      <ChevronDown size={14} className={`transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {userMenuOpen && (
                      <div className="absolute right-0 top-full mt-2 w-52 bg-noir-900 border border-noir-700 shadow-2xl z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                        <div className="px-4 py-3 border-b border-noir-800">
                          <p className="text-[10px] text-noir-500 font-mono uppercase tracking-wider">Signed in as</p>
                          <p className="text-sm font-medium text-noir-200 truncate">{user.email}</p>
                        </div>
                        <button
                          onClick={() => {
                            setUserMenuOpen(false);
                            setWalletModalOpen(true);
                          }}
                          className="flex items-center gap-3 px-4 py-3 text-sm text-gold-400 hover:bg-noir-800 transition-colors w-full text-left"
                        >
                          <Wallet size={14} /> LUXE Wallet (₹{walletBalance.toFixed(2)})
                        </button>
                        <Link
                          to="/wishlist"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 text-sm text-noir-300 hover:text-gold-400 hover:bg-noir-800 transition-colors"
                        >
                          <Heart size={14} className={wishlistCount > 0 ? 'text-red-400 fill-red-400/20' : 'text-noir-400'} />
                          <span>My Wishlist</span>
                          {wishlistCount > 0 && (
                            <span className="ml-auto text-[10px] font-mono px-1.5 py-0.5 rounded bg-noir-800 border border-noir-700 text-gold-400">
                              {wishlistCount}
                            </span>
                          )}
                        </Link>
                        <Link
                          to="/orders"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 text-sm text-noir-300 hover:text-gold-400 hover:bg-noir-800 transition-colors"
                        >
                          <Package size={14} /> My Orders
                        </Link>
                        <Link
                          to="/profile"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 text-sm text-noir-300 hover:text-gold-400 hover:bg-noir-800 transition-colors"
                        >
                          <User size={14} /> Profile
                        </Link>
                        {isSeller && !isAdmin && (
                          <Link
                            to="/seller"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-3 px-4 py-3 text-sm text-amber-400 hover:bg-noir-800 transition-colors border-t border-noir-800"
                          >
                            <Store size={14} /> Seller Portal
                          </Link>
                        )}
                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-3 px-4 py-3 text-sm text-gold-500 hover:bg-noir-800 transition-colors border-t border-noir-800"
                          >
                            <ShieldCheck size={14} /> Admin Console
                          </Link>
                        )}
                        {(isCourier || isAdmin || isSeller) && (
                          <Link
                            to="/courier"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-3 px-4 py-3 text-sm text-amber-400 hover:bg-noir-800 transition-colors border-t border-noir-800"
                          >
                            <Truck size={14} /> Courier Fleet Portal
                          </Link>
                        )}
                        <button
                          onClick={() => {
                            setUserMenuOpen(false);
                            logout();
                          }}
                          className="flex items-center gap-3 px-4 py-3 text-sm text-noir-400 hover:text-red-400 hover:bg-noir-800 transition-colors w-full border-t border-noir-800"
                        >
                          <LogOut size={14} /> Sign Out
                        </button>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <Link to="/login" className="btn-primary text-sm py-2 px-4">Sign In</Link>
              )}

              <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden text-slate-200 hover:text-amber-400 transition-colors">
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {menuOpen && (
          <div ref={mobileMenuRef} className="md:hidden bg-[#131921] dark:bg-noir-950 border-t border-[#232f3e] dark:border-noir-800">
            {categories.map((cat) => (
              <Link
                key={cat}
                to={`/products?category=${cat}`}
                onClick={() => setMenuOpen(false)}
                className="block px-6 py-3 text-sm text-slate-300 hover:text-amber-400 border-b border-[#232f3e] dark:border-noir-900 transition-colors"
              >
                {cat}
              </Link>
            ))}
          </div>
        )}
      </nav>
      </header>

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

      {/* LUXE Store Credit Wallet Modal */}
      <WalletModal
        isOpen={walletModalOpen}
        onClose={() => setWalletModalOpen(false)}
        onBalanceUpdate={(b) => setWalletBalance(b)}
      />

      {/* LUXE Private Concierge Occasion Styling Drawer */}
      <ConciergeDrawer
        isOpen={conciergeOpen}
        onClose={() => setConciergeOpen(false)}
      />
    </>
  );
}
