import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  ShoppingBag,
  Trash2,
  Share2,
  ExternalLink,
  ArrowRight,
  Sparkles,
  Check,
  ShieldCheck,
  Package,
  Plus,
} from 'lucide-react';
import api from '../utils/api';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import toast from 'react-hot-toast';

export default function Wishlist() {
  const [items, setItems] = useState([]);
  const [suggestedProducts, setSuggestedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [movingId, setMovingId] = useState(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const { removeFromWishlist, toggleWishlist, isWishlisted, clearWishlist } = useWishlist();
  const { addToCart } = useCart();

  const fetchWishlist = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/wishlist');
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load wishlist');
    } finally {
      setLoading(false);
    }
  };

  // Fetch a few popular products to show when wishlist is empty
  const fetchSuggestedProducts = async () => {
    try {
      const { data } = await api.get('/products?limit=4');
      const list = data?.products || data || [];
      if (Array.isArray(list)) {
        setSuggestedProducts(list.slice(0, 4));
      }
    } catch (err) {
      console.warn('Failed to load suggested items:', err.message);
    }
  };

  useEffect(() => {
    fetchWishlist();
    fetchSuggestedProducts();
  }, []);

  const handleRemove = async (productId, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setItems((prev) => prev.filter((item) => item.productId !== productId && item.id !== productId));
    await removeFromWishlist(productId);
  };

  const handleMoveToCart = async (item, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    const { product } = item;
    if (!product || !product.inStock) {
      toast.error('This luxury piece is currently out of stock');
      return;
    }

    const pId = item.productId || product.id;
    setMovingId(pId);
    try {
      addToCart(product, 1);
      await removeFromWishlist(pId);
      setItems((prev) => prev.filter((i) => (i.productId || i.product?.id) !== pId));
      toast.success(`${product.name} moved to cart!`, { icon: '🛍️' });
    } catch (err) {
      toast.error('Failed to move item to cart');
    } finally {
      setMovingId(null);
    }
  };

  const handleMoveAllToCart = async () => {
    const available = items.filter((i) => i.product?.inStock);
    if (available.length === 0) {
      toast.error('No items currently in stock to move');
      return;
    }

    for (const item of available) {
      addToCart(item.product, 1);
      await removeFromWishlist(item.productId || item.product?.id);
    }

    setItems((prev) => prev.filter((i) => !i.product?.inStock));
    toast.success(`Moved ${available.length} items to your cart!`, {
      icon: '🛍️',
    });
  };

  const handleShareWishlist = () => {
    const shareUrl = window.location.href;
    navigator.clipboard.writeText(shareUrl);
    setCopiedShare(true);
    toast.success('Wishlist link copied to clipboard!', { icon: '📋' });
    setTimeout(() => setCopiedShare(false), 2500);
  };

  const handleConfirmClear = async () => {
    setItems([]);
    await clearWishlist();
    setConfirmClearOpen(false);
  };

  const handleQuickAddSuggested = async (prodId, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    await toggleWishlist(prodId);
    fetchWishlist();
  };

  return (
    <div className="min-h-screen bg-slate-100/60 dark:bg-noir-950 text-slate-900 dark:text-noir-100 pt-28 sm:pt-32 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 sm:pb-5 border-b border-slate-200 dark:border-noir-800 gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
              <p className="text-[11px] font-bold tracking-wider text-amber-700 dark:text-gold-400 uppercase">
                Saved Luxury Collection
              </p>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-noir-50 flex items-center gap-2.5">
              My Luxury Wishlist
              <span className="text-xs font-bold px-2.5 py-0.5 bg-amber-50 dark:bg-gold-500/15 border border-amber-300 dark:border-gold-500/30 text-amber-800 dark:text-gold-300 rounded-full">
                {items.length} {items.length === 1 ? 'piece' : 'pieces'}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-noir-400 mt-1 max-w-xl font-medium">
              Your private sanctuary of saved fine watches, designer accessories, artisanal leather, and rare perfumes.
            </p>
          </div>

          {items.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5 pt-2 sm:pt-0">
              <button
                onClick={() => setConfirmClearOpen(true)}
                className="px-3.5 py-2 bg-white dark:bg-noir-900 border border-slate-300 dark:border-noir-700 hover:border-red-300 dark:hover:border-red-800 text-slate-700 dark:text-noir-200 hover:text-red-600 dark:hover:text-red-400 text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
                title="Remove all items from your wishlist"
              >
                <Trash2 size={14} />
                <span>Clear Wishlist</span>
              </button>

              <button
                onClick={handleShareWishlist}
                className="px-3.5 py-2 bg-white dark:bg-noir-900 border border-slate-300 dark:border-noir-700 hover:border-slate-400 text-slate-700 dark:text-noir-200 hover:text-slate-900 dark:hover:text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-colors"
              >
                {copiedShare ? <Check size={14} className="text-emerald-500" /> : <Share2 size={14} />}
                <span>{copiedShare ? 'Copied' : 'Share Wishlist'}</span>
              </button>

              <button
                onClick={handleMoveAllToCart}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-colors"
              >
                <ShoppingBag size={14} />
                <span>Move All to Cart</span>
              </button>
            </div>
          )}
        </div>

        {/* Content Body */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="bg-white dark:bg-noir-900/40 border border-slate-200 dark:border-noir-800 rounded-xl p-4 animate-pulse space-y-3"
              >
                <div className="aspect-square bg-slate-100 dark:bg-noir-800 rounded-lg" />
                <div className="h-3.5 bg-slate-100 dark:bg-noir-800 rounded w-1/3" />
                <div className="h-4 bg-slate-100 dark:bg-noir-800 rounded w-4/5" />
                <div className="h-5 bg-slate-100 dark:bg-noir-800 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          /* Empty State View */
          <div className="space-y-8">
            <div className="bg-white dark:bg-noir-900/60 border border-slate-200 dark:border-noir-800 rounded-2xl p-6 sm:p-10 text-center max-w-xl mx-auto shadow-sm">
              <div className="w-16 h-16 rounded-full bg-amber-50 dark:bg-gold-500/10 border border-amber-200 dark:border-gold-500/30 text-amber-500 dark:text-gold-400 mx-auto flex items-center justify-center mb-4 shadow-sm">
                <Heart size={28} className="stroke-[1.8]" />
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-noir-50 mb-2">
                Your Wishlist is Empty
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-noir-400 mb-6 max-w-md mx-auto font-medium leading-relaxed">
                Explore our verified marketplace of authenticated luxury timepieces, couture garments, and bespoke jewelry to save your dream items.
              </p>

              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md hover:shadow-lg"
              >
                <Sparkles size={14} />
                <span>Explore Luxury Catalog</span>
                <ArrowRight size={14} />
              </Link>

              {/* Category Quick Chips */}
              <div className="mt-6 pt-5 border-t border-slate-100 dark:border-noir-800/80 flex flex-wrap items-center justify-center gap-2">
                <span className="text-[11px] font-bold text-slate-400 dark:text-noir-500 uppercase tracking-wider mr-1">
                  Popular Categories:
                </span>
                {[
                  { label: 'Electronics', href: '/products?category=Electronics' },
                  { label: 'Clothing', href: '/products?category=Clothing' },
                  { label: 'Books', href: '/products?category=Books' },
                  { label: 'Home & Garden', href: '/products?category=Home+%26+Garden' },
                ].map((cat) => (
                  <Link
                    key={cat.label}
                    to={cat.href}
                    className="text-xs font-semibold px-3 py-1 bg-slate-100 dark:bg-noir-800 text-slate-700 dark:text-noir-300 hover:bg-amber-50 dark:hover:bg-gold-500/20 hover:text-amber-800 dark:hover:text-gold-300 rounded-full transition-colors"
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* Popular Items to Consider */}
            {suggestedProducts.length > 0 && (
              <div className="space-y-3.5 pt-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-noir-200 flex items-center gap-2">
                    <Sparkles size={14} className="text-amber-500" />
                    <span>Popular Luxury Items to Save</span>
                  </h3>
                  <Link
                    to="/products"
                    className="text-xs font-bold text-amber-600 dark:text-gold-400 hover:text-amber-700 dark:hover:text-gold-300 transition-colors"
                  >
                    View All Products &rarr;
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                  {suggestedProducts.map((p) => {
                    const isSaved = isWishlisted(p.id);
                    return (
                      <div
                        key={p.id}
                        className="group bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 hover:border-amber-400 rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
                      >
                        <div className="relative aspect-square overflow-hidden bg-slate-100 dark:bg-noir-950">
                          <img
                            src={p.images?.[0] || 'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=600'}
                            alt={p.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <button
                            type="button"
                            onClick={(e) => handleQuickAddSuggested(p.id, e)}
                            className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full border flex items-center justify-center transition-colors shadow-sm ${
                              isSaved
                                ? 'bg-amber-500 border-amber-500 text-white'
                                : 'bg-white/90 dark:bg-noir-950/80 border-slate-200 dark:border-noir-700 text-slate-500 dark:text-noir-400 hover:text-amber-600'
                            }`}
                            title={isSaved ? 'In Wishlist' : 'Add to Wishlist'}
                          >
                            <Heart size={14} className={isSaved ? 'fill-white' : ''} />
                          </button>
                        </div>

                        <div className="p-3.5 flex flex-col flex-1 justify-between">
                          <div>
                            <span className="text-[10px] font-bold text-amber-700 dark:text-gold-400 uppercase tracking-wider block mb-1">
                              {p.brand || 'LUXE'}
                            </span>
                            <Link to={`/products/${p.id}`}>
                              <h4 className="text-xs font-bold text-slate-900 dark:text-noir-100 hover:text-amber-600 line-clamp-1">
                                {p.name}
                              </h4>
                            </Link>
                          </div>

                          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-noir-800 flex items-center justify-between">
                            <span className="text-sm font-bold text-slate-900 dark:text-noir-50">
                              ₹{Number(p.price || 0).toLocaleString()}
                            </span>
                            <Link
                              to={`/products/${p.id}`}
                              className="text-xs font-bold text-amber-600 dark:text-gold-400 hover:text-amber-700 hover:underline"
                            >
                              View &rarr;
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Wishlist Items Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {items.map((item) => {
              const product = item.product || item;
              if (!product) return null;
              const discount = product.originalPrice
                ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
                : 0;

              return (
                <div
                  key={item.id || product.id}
                  className="group relative bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-800 hover:border-amber-400 transition-all duration-300 flex flex-col rounded-xl overflow-hidden shadow-xs hover:shadow-md"
                >
                  {/* Top Image Box */}
                  <div className="relative aspect-square overflow-hidden bg-slate-100 dark:bg-noir-950">
                    <img
                      src={
                        product.images?.[0] ||
                        'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=600'
                      }
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        e.target.src =
                          'https://images.unsplash.com/photo-1560393464-5c69a73c5770?w=600';
                      }}
                    />

                    {/* Discount Badge */}
                    {discount > 0 && (
                      <div className="absolute top-2.5 left-2.5 bg-emerald-600 text-white text-[11px] font-bold px-2 py-0.5 rounded shadow-sm">
                        -{discount}% OFF
                      </div>
                    )}

                    {/* Stock Status Badge */}
                    {!product.inStock ? (
                      <div className="absolute inset-0 bg-slate-900/60 dark:bg-noir-950/75 backdrop-blur-[2px] flex items-center justify-center">
                        <span className="text-xs font-bold text-white uppercase tracking-wider px-3 py-1 border border-white/30 bg-black/40 rounded-full">
                          Sold Out
                        </span>
                      </div>
                    ) : product.stock <= 3 ? (
                      <div className="absolute bottom-2.5 left-2.5 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm">
                        Only {product.stock} Left
                      </div>
                    ) : null}

                    {/* Quick Remove Button */}
                    <button
                      onClick={(e) => handleRemove(product.id, e)}
                      title="Remove from wishlist"
                      className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/95 dark:bg-noir-950/80 backdrop-blur-sm border border-slate-200 dark:border-noir-700 text-slate-500 hover:text-red-500 hover:border-red-300 flex items-center justify-center transition-colors shadow-sm"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  {/* Card Details */}
                  <div className="p-4 flex flex-col flex-1 justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold tracking-wider text-amber-700 dark:text-gold-400 uppercase">
                          {product.brand || 'LUXE Prime'}
                        </span>
                        {product.sellerName && (
                          <span className="text-[10px] text-slate-400 dark:text-noir-500 truncate max-w-[120px]">
                            {product.sellerName}
                          </span>
                        )}
                      </div>

                      <Link to={`/products/${product.id}`} className="hover:text-amber-600 transition-colors">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-noir-100 line-clamp-2 leading-snug mb-2">
                          {product.name}
                        </h3>
                      </Link>

                      {/* Authenticity Guarantee */}
                      <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold mb-3">
                        <ShieldCheck size={13} />
                        <span>Verified Authentic</span>
                      </div>
                    </div>

                    {/* Price and Cart Action */}
                    <div className="pt-3 border-t border-slate-100 dark:border-noir-800/80 flex items-center justify-between">
                      <div>
                        <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                          ₹{Number(product.price || 0).toLocaleString()}
                        </div>
                        {product.originalPrice && (
                          <div className="text-xs text-slate-400 dark:text-noir-500 line-through">
                            ₹{Number(product.originalPrice).toLocaleString()}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Link
                          to={`/products/${product.id}`}
                          className="w-8 h-8 rounded-lg border border-slate-200 dark:border-noir-800 hover:border-slate-300 flex items-center justify-center text-slate-600 dark:text-noir-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                          title="View Product"
                        >
                          <ExternalLink size={13} />
                        </Link>

                        <button
                          onClick={(e) => handleMoveToCart(item, e)}
                          disabled={!product.inStock || movingId === product.id}
                          className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
                        >
                          <ShoppingBag size={13} />
                          <span>{movingId === product.id ? 'Moving...' : 'Move to Cart'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer Luxury Guarantee Banner */}
        <div className="pt-4 border-t border-slate-200 dark:border-noir-800 grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="flex items-center gap-3.5 p-3.5 bg-white dark:bg-noir-900/60 border border-slate-200 dark:border-noir-800 rounded-xl shadow-xs">
            <div className="w-9 h-9 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-gold-400 shrink-0">
              <Package size={17} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-noir-100">White-Glove Shipping</p>
              <p className="text-[11px] text-slate-500 dark:text-noir-400 font-medium">Insured express delivery directly to your door.</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 p-3.5 bg-white dark:bg-noir-900/60 border border-slate-200 dark:border-noir-800 rounded-xl shadow-xs">
            <div className="w-9 h-9 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-gold-400 shrink-0">
              <ShieldCheck size={17} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-noir-100">100% Certified Luxury</p>
              <p className="text-[11px] text-slate-500 dark:text-noir-400 font-medium">Double-verified authenticity by master appraisers.</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 p-3.5 bg-white dark:bg-noir-900/60 border border-slate-200 dark:border-noir-800 rounded-xl shadow-xs">
            <div className="w-9 h-9 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-gold-400 shrink-0">
              <Sparkles size={17} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-noir-100">Price Protection</p>
              <p className="text-[11px] text-slate-500 dark:text-noir-400 font-medium">Live winning buy-box prices tracked 24/7.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Clear Wishlist Confirmation Modal */}
      {confirmClearOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-noir-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-noir-900 border border-slate-200 dark:border-noir-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-500/10 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center">
              <Trash2 size={24} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-noir-50">Clear Wishlist?</h3>
              <p className="text-xs text-slate-500 dark:text-noir-400 mt-1">
                Are you sure you want to remove all {items.length} {items.length === 1 ? 'item' : 'items'} from your saved luxury wishlist?
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-noir-800 hover:bg-slate-200 dark:hover:bg-noir-700 text-slate-700 dark:text-noir-200 text-xs font-bold rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClear}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-colors shadow-sm"
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
