import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Sparkles,
  ShoppingBag,
  Check,
  ArrowRight,
  ShieldCheck,
  ExternalLink,
  Layers,
  Award,
  Crown,
  Briefcase,
  Compass,
  Wine,
} from 'lucide-react';
import api from '../utils/api';
import { useCart } from '../context/CartContext';
import toast from 'react-hot-toast';

const OCCASIONS = [
  {
    id: 'GALA',
    title: 'Black Tie Gala & Soirée',
    tagline: 'Refined obsidian, haute horlogerie, and evening elegance',
    icon: Crown,
    categoryPreferences: ['Electronics', 'Clothing', 'Beauty'],
  },
  {
    id: 'RIVIERA',
    title: 'Riviera & Summer Escape',
    tagline: 'Artisanal crafts, travel leisure, and sun-soaked minimalism',
    icon: Compass,
    categoryPreferences: ['Home & Garden', 'Clothing', 'Sports'],
  },
  {
    id: 'BOARDROOM',
    title: 'Executive Boardroom',
    tagline: 'Understated power, executive timepieces, and bespoke precision',
    icon: Briefcase,
    categoryPreferences: ['Electronics', 'Books', 'Clothing'],
  },
  {
    id: 'AUCTION',
    title: 'Private Auction & Vernissage',
    tagline: 'Avant-garde acoustics, collector pieces, and fine design',
    icon: Wine,
    categoryPreferences: ['Electronics', 'Home & Garden', 'Beauty'],
  },
];

const STYLES = [
  { id: 'ALL', label: 'All Aesthetics' },
  { id: 'OBSIDIAN', label: 'Obsidian & Titanium' },
  { id: 'GOLD', label: 'Classic Gold & Leather' },
  { id: 'MINIMAL', label: 'Architectural Minimalist' },
];

export default function ConciergeDrawer({ isOpen, onClose }) {
  const [selectedOccasion, setSelectedOccasion] = useState('GALA');
  const [selectedStyle, setSelectedStyle] = useState('ALL');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [addingAll, setAddingAll] = useState(false);

  const { addToCart } = useCart();

  useEffect(() => {
    if (!isOpen) return;

    setLoading(true);
    api.get('/products?limit=24')
      .then((res) => {
        setProducts(res.data.products || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Filter curated ensemble based on chosen occasion
  const currentOccasionObj = OCCASIONS.find((o) => o.id === selectedOccasion) || OCCASIONS[0];

  // Pick 3 complimentary items for the ensemble
  const ensemble = products
    .filter((p) => {
      if (!p.price) return false;
      // Prefer items matching categories
      return currentOccasionObj.categoryPreferences.some(
        (cat) => cat.toLowerCase() === (p.category || '').toLowerCase()
      );
    })
    .slice(0, 3);

  // If category matching yielded < 3, fill with top available products
  const finalEnsemble =
    ensemble.length >= 2
      ? ensemble
      : products.slice(0, 3);

  const ensembleSubtotal = finalEnsemble.reduce((sum, p) => sum + Number(p.price || 0), 0);
  const bundleDiscount = Math.round(ensembleSubtotal * 0.08); // 8% ensemble styling discount
  const ensembleTotal = Math.max(0, ensembleSubtotal - bundleDiscount);

  const handleAddEnsembleToBag = () => {
    if (finalEnsemble.length === 0) return;
    setAddingAll(true);
    try {
      finalEnsemble.forEach((item) => {
        addToCart(item, 1);
      });
      toast.success(
        `Added complete ${currentOccasionObj.title} look (${finalEnsemble.length} curated pieces) to your bag!`,
        { icon: '✨' }
      );
      onClose();
    } catch {
      toast.error('Failed to add ensemble to cart');
    } finally {
      setAddingAll(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] overflow-hidden animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-noir-950/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-xl bg-noir-950 border-l border-gold-500/30 shadow-2xl flex flex-col">
          {/* Drawer Header */}
          <div className="p-6 bg-noir-900 border-b border-noir-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gold-500/10 border border-gold-500/40 flex items-center justify-center text-gold-400 shadow-md shadow-gold-500/10">
                <Sparkles size={18} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-gold-400 font-bold">
                    LUXE Private Concierge
                  </span>
                  <span className="text-[9px] font-mono bg-noir-800 border border-noir-700 text-noir-400 px-1.5 py-0.5 rounded">
                    AI Haute Stylist
                  </span>
                </div>
                <h2 className="text-lg font-serif font-bold text-white tracking-wide">
                  Occasion Styling & Ensembles
                </h2>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 text-noir-400 hover:text-white hover:bg-noir-800 rounded transition-colors"
              title="Close Concierge"
            >
              <X size={20} />
            </button>
          </div>

          {/* Drawer Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Step 1: Select Occasion */}
            <div>
              <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2.5">
                1. Select Desired Occasion
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {OCCASIONS.map((occ) => {
                  const Icon = occ.icon;
                  const isSelected = selectedOccasion === occ.id;
                  return (
                    <button
                      key={occ.id}
                      type="button"
                      onClick={() => setSelectedOccasion(occ.id)}
                      className={`p-3 rounded text-left border transition-all ${
                        isSelected
                          ? 'border-gold-500 bg-gold-500/10 ring-1 ring-gold-500/30'
                          : 'border-noir-800 bg-noir-900/60 hover:border-noir-700 text-noir-400'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Icon size={14} className={isSelected ? 'text-gold-400' : 'text-noir-500'} />
                        <span className={`text-xs font-mono font-bold ${isSelected ? 'text-white' : 'text-noir-300'}`}>
                          {occ.title.split(' ')[0]} {occ.title.split(' ')[1] || ''}
                        </span>
                      </div>
                      <p className="text-[10px] text-noir-500 font-sans line-clamp-1">{occ.tagline}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Aesthetics Filter */}
            <div>
              <label className="block text-xs font-mono uppercase tracking-widest text-noir-400 mb-2">
                2. Preferred Aesthetic
              </label>
              <div className="flex flex-wrap gap-1.5">
                {STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedStyle(st.id)}
                    className={`px-3 py-1 text-xs font-mono rounded transition-colors ${
                      selectedStyle === st.id
                        ? 'bg-gold-500 text-noir-950 font-bold'
                        : 'bg-noir-900 border border-noir-800 text-noir-400 hover:text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Curated Ensemble Recommendation Box */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-gold-400 animate-pulse" />
                  <h3 className="text-xs font-mono uppercase tracking-widest text-gold-400 font-bold">
                    Curated {currentOccasionObj.title} Ensemble
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                  8% Ensemble Perk Applied
                </span>
              </div>

              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="p-3 bg-noir-900 border border-noir-800 rounded animate-pulse h-16" />
                  ))}
                </div>
              ) : finalEnsemble.length === 0 ? (
                <div className="p-8 text-center text-noir-500 font-mono text-xs border border-noir-800 rounded">
                  No products found for this occasion filter.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {finalEnsemble.map((product, idx) => (
                    <div
                      key={product._id || product.id}
                      className="p-3 bg-noir-900/70 border border-noir-800 rounded flex items-center justify-between gap-3 group hover:border-gold-500/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-noir-800 text-gold-400 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <img
                          src={product.images?.[0] || 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=100'}
                          alt={product.name}
                          className="w-12 h-12 rounded object-cover bg-noir-950 shrink-0 border border-noir-800"
                          onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=100'; }}
                        />
                        <div className="min-w-0">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-noir-500 block truncate">
                            {product.brand}
                          </span>
                          <Link
                            to={`/products/${product._id || product.id}`}
                            onClick={onClose}
                            className="text-xs font-medium text-noir-100 hover:text-gold-400 transition-colors block truncate"
                          >
                            {product.name}
                          </Link>
                          <span className="text-xs font-mono font-bold text-gold-400">
                            ${Number(product.price).toFixed(2)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          addToCart(product, 1);
                          toast.success(`${product.name} added to bag!`, { icon: '🛍️' });
                        }}
                        className="p-2 text-noir-400 hover:text-gold-400 hover:bg-noir-800 rounded transition-colors shrink-0"
                        title="Add only this item"
                      >
                        <ShoppingBag size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Styling Notes */}
            <div className="p-3.5 bg-noir-900/40 border border-noir-800/80 rounded space-y-1 text-xs">
              <p className="font-mono text-noir-300 font-semibold flex items-center gap-1.5 text-[11px]">
                <ShieldCheck size={14} className="text-gold-400" />
                Concierge Guarantee & Synchronized Delivery
              </p>
              <p className="text-[11px] text-noir-500 font-light leading-relaxed">
                All pieces in this ensemble are certified authentic and routed via priority express courier to arrive together in a presentation box.
              </p>
            </div>
          </div>

          {/* Drawer Footer & Ensemble Purchase Action */}
          <div className="p-6 bg-noir-900 border-t border-noir-800 space-y-3">
            <div className="flex items-baseline justify-between text-xs font-mono">
              <span className="text-noir-400">Total Ensemble Value:</span>
              <div className="text-right">
                {bundleDiscount > 0 && (
                  <span className="text-noir-500 line-through mr-2 font-mono">
                    ${ensembleSubtotal.toFixed(2)}
                  </span>
                )}
                <span className="font-display text-xl font-bold text-white">
                  ${ensembleTotal.toFixed(2)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={finalEnsemble.length === 0 || addingAll}
              onClick={handleAddEnsembleToBag}
              className="w-full btn-primary py-3 text-xs font-mono uppercase font-bold tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-gold-500/10 disabled:opacity-50"
            >
              <ShoppingBag size={15} />
              {addingAll ? 'Curating in Bag...' : `Add Complete Look to Bag (${finalEnsemble.length} Pieces)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
